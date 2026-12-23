import { randomUUID } from 'crypto'

import { AzureBlobFileStorage } from '../azure-blob-file-storage'
import type { FileStorage } from '../file-storage'
import { MinioFileStorage } from '../minio-file-storage'
import { InMemoryFileStorage } from './in-memory-file-storage'

/**
 * Backends for the storage integration tests. In-memory always runs; real backends run
 * only when their variables are set, each in a fresh randomly named bucket/container
 * that is deleted afterwards:
 *
 *   STORAGE_IT_MINIO_ENDPOINT=localhost:9000 STORAGE_IT_MINIO_ACCESS_KEY=… STORAGE_IT_MINIO_SECRET_KEY=…
 *   STORAGE_IT_AZURE_CONNECTION_STRING="UseDevelopmentStorage=true"
 *
 * Point them at local containers only (docker-compose.minio.yml, docker-compose.azurite.yml).
 */
export interface TestBackend {
    name: string
    create(): Promise<{ storage: FileStorage; cleanup(): Promise<void> }>
}

const uniqueContainerName = () => `it-${randomUUID().slice(0, 8)}`

export const inMemoryBackend: TestBackend = {
    name: 'in-memory',
    create: async () => ({ storage: new InMemoryFileStorage(), cleanup: async () => {} }),
}

const minioBackend = (endpoint: string, accessKey: string, secretKey: string): TestBackend => ({
    name: `minio ${endpoint}`,
    create: async () => {
        const { Client } = await import('minio')
        const [endPoint, port = '9000'] = endpoint.split(':')
        const client = new Client({
            endPoint,
            port: Number(port),
            useSSL: false,
            accessKey,
            secretKey,
        })
        const bucket = uniqueContainerName()
        const storage = new MinioFileStorage(client, bucket)
        await storage.createContainerIfMissing()
        const cleanup = async () => {
            for (const object of await storage.list('')) await storage.remove(object.key)
            await client.removeBucket(bucket)
        }
        return { storage, cleanup }
    },
})

const azureBackend = (connectionString: string): TestBackend => ({
    name: 'azure blob',
    create: async () => {
        const { BlobServiceClient } = await import('@azure/storage-blob')
        const container =
            BlobServiceClient.fromConnectionString(connectionString).getContainerClient(
                uniqueContainerName(),
            )
        const storage = new AzureBlobFileStorage(container)
        await storage.createContainerIfMissing()
        return {
            storage,
            cleanup: async () => {
                await container.deleteIfExists()
            },
        }
    },
})

export const configuredMinioBackend = (env = process.env): TestBackend | undefined => {
    const { STORAGE_IT_MINIO_ENDPOINT, STORAGE_IT_MINIO_ACCESS_KEY, STORAGE_IT_MINIO_SECRET_KEY } =
        env
    return STORAGE_IT_MINIO_ENDPOINT && STORAGE_IT_MINIO_ACCESS_KEY && STORAGE_IT_MINIO_SECRET_KEY
        ? minioBackend(
              STORAGE_IT_MINIO_ENDPOINT,
              STORAGE_IT_MINIO_ACCESS_KEY,
              STORAGE_IT_MINIO_SECRET_KEY,
          )
        : undefined
}

export const configuredAzureBackend = (env = process.env): TestBackend | undefined =>
    env.STORAGE_IT_AZURE_CONNECTION_STRING
        ? azureBackend(env.STORAGE_IT_AZURE_CONNECTION_STRING)
        : undefined

/** In-memory plus every configured real backend. */
export const allTestBackends = (): TestBackend[] =>
    [inMemoryBackend, configuredMinioBackend(), configuredAzureBackend()].filter(
        (backend): backend is TestBackend => backend !== undefined,
    )

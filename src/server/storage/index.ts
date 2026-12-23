import { DefaultAzureCredential } from '@azure/identity'
import { BlobServiceClient } from '@azure/storage-blob'
import { Client } from 'minio'

import logger from '@/server/logger'

import { AzureBlobFileStorage } from './azure-blob-file-storage'
import type { FileStorage } from './file-storage'
import { MinioFileStorage } from './minio-file-storage'
import type { AzureBlobStorageConfig, Env, MinioStorageConfig } from './storage-config'
import {
    readAutoCreateContainer,
    readAzureBlobConfig,
    readMinioConfig,
    readStorageProvider,
} from './storage-config'

export type { FileMetadata, FileStorage, StorageProvider, StoredObject } from './file-storage'

export const createMinioFileStorage = (config: MinioStorageConfig): MinioFileStorage => {
    const { bucket, endPoint, port, useSSL, accessKey, secretKey } = config
    logger.info(
        `File storage: MinIO | Bucket: ${bucket} | Endpoint: ${endPoint}:${port} | UseSSL: ${useSSL} | AccessKey: ${accessKey}`,
    )
    return new MinioFileStorage(
        new Client({ endPoint, port, useSSL, accessKey, secretKey }),
        bucket,
    )
}

/**
 * A connection string (Azurite, or a secret) wins over the account URL. With only the
 * account URL, DefaultAzureCredential authenticates - in Azure Container Apps that is
 * the app's managed identity (set AZURE_CLIENT_ID for a user-assigned one).
 */
export const createAzureBlobFileStorage = (
    config: AzureBlobStorageConfig,
): AzureBlobFileStorage => {
    const { connectionString, accountUrl, containerName } = config
    const service = connectionString
        ? BlobServiceClient.fromConnectionString(connectionString)
        : new BlobServiceClient(accountUrl as string, new DefaultAzureCredential())
    const auth = connectionString ? 'connection string' : 'managed identity'
    logger.info(
        `File storage: Azure Blob | Container: ${containerName} | Account: ${service.url} | Auth: ${auth}`,
    )
    return new AzureBlobFileStorage(service.getContainerClient(containerName))
}

export const createFileStorage = (env: Env = process.env): FileStorage =>
    readStorageProvider(env) === 'azure'
        ? createAzureBlobFileStorage(readAzureBlobConfig(env))
        : createMinioFileStorage(readMinioConfig(env))

const checkContainer = async (storage: FileStorage, autoCreate: boolean) => {
    const label = `${storage.provider} container "${storage.container}"`
    try {
        if (autoCreate) {
            await storage.createContainerIfMissing()
        } else if (!(await storage.containerExists())) {
            logger.error(`File storage: ${label} does not exist`)
        }
    } catch (error) {
        logger.error(`File storage: cannot reach ${label}`, error)
    }
}

let fileStorage: FileStorage | undefined

/** The app's file storage, chosen by STORAGE_PROVIDER and created on first use. */
export const getFileStorage = (): FileStorage => {
    if (!fileStorage) {
        fileStorage = createFileStorage()
        void checkContainer(fileStorage, readAutoCreateContainer())
    }
    return fileStorage
}

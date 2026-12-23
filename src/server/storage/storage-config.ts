import type { StorageProvider } from './file-storage'

export type Env = Record<string, string | undefined>

const STORAGE_PROVIDERS: readonly StorageProvider[] = ['minio', 'azure']

const isStorageProvider = (value: string): value is StorageProvider =>
    (STORAGE_PROVIDERS as readonly string[]).includes(value)

/** `STORAGE_PROVIDER`, defaulting to `minio` so environments switch explicitly. */
export const readStorageProvider = (env: Env = process.env): StorageProvider => {
    const value = (env.STORAGE_PROVIDER ?? 'minio').trim().toLowerCase()
    if (!isStorageProvider(value)) {
        throw new Error(
            `Unknown STORAGE_PROVIDER "${env.STORAGE_PROVIDER}". Use one of: ${STORAGE_PROVIDERS.join(', ')}`,
        )
    }
    return value
}

/** `STORAGE_AUTO_CREATE_CONTAINER=true` creates a missing bucket/container (local setups). */
export const readAutoCreateContainer = (env: Env = process.env): boolean =>
    env.STORAGE_AUTO_CREATE_CONTAINER?.toLowerCase() === 'true'

export interface MinioStorageConfig {
    bucket: string
    endPoint: string
    port: number
    useSSL: boolean
    accessKey: string
    secretKey: string
}

/**
 * Same variables and fallbacks as the former `src/server/s3client.ts`. The deploy
 * workflows pass the per-environment `_DEV` / `_TEST` / `_PROD` key names.
 */
export const readMinioConfig = (env: Env = process.env): MinioStorageConfig => ({
    bucket: env.MINIO_BUCKET_NAME ?? 'panda-files',
    endPoint: env.MINIO_ENDPOINT ?? 'localhost',
    port: Number.parseInt(env.MINIO_PORT ?? '9000'),
    useSSL: env.MINIO_USE_SSL?.toLowerCase() === 'true',
    accessKey:
        env.MINIO_ACCESS_KEY ??
        env.MINIO_ACCESS_KEY_DEV ??
        env.MINIO_ACCESS_KEY_TEST ??
        env.MINIO_ACCESS_KEY_PROD ??
        '12345678',
    secretKey:
        env.MINIO_SECRET_KEY ??
        env.MINIO_SECRET_KEY_DEV ??
        env.MINIO_SECRET_KEY_TEST ??
        env.MINIO_SECRET_KEY_PROD ??
        '12345678',
})

export interface AzureBlobStorageConfig {
    containerName: string
    /** Shared-key connection string - Azurite locally, or a secret in Azure. */
    connectionString?: string
    /** `https://<account>.blob.core.windows.net` - authenticates with managed identity. */
    accountUrl?: string
}

export const readAzureBlobConfig = (env: Env = process.env): AzureBlobStorageConfig => {
    const connectionString = env.AZURE_STORAGE_CONNECTION_STRING?.trim() || undefined
    const accountUrl = env.AZURE_STORAGE_ACCOUNT_URL?.trim() || undefined

    if (!connectionString && !accountUrl) {
        throw new Error(
            'Azure Blob storage needs AZURE_STORAGE_CONNECTION_STRING or AZURE_STORAGE_ACCOUNT_URL',
        )
    }

    return {
        containerName: env.AZURE_STORAGE_CONTAINER_NAME?.trim() || 'panda-files',
        connectionString,
        accountUrl,
    }
}

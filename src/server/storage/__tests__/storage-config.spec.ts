import {
    readAutoCreateContainer,
    readAzureBlobConfig,
    readMinioConfig,
    readStorageProvider,
} from '../storage-config'

describe('readStorageProvider', () => {
    it('defaults to minio so environments switch explicitly', () => {
        expect(readStorageProvider({})).toBe('minio')
    })

    it.each(['azure', 'AZURE', ' azure '])('accepts %p', value => {
        expect(readStorageProvider({ STORAGE_PROVIDER: value })).toBe('azure')
    })

    it('rejects an unknown provider instead of silently using MinIO', () => {
        expect(() => readStorageProvider({ STORAGE_PROVIDER: 's3' })).toThrow(
            'Unknown STORAGE_PROVIDER "s3"',
        )
    })
})

describe('readAutoCreateContainer', () => {
    it('is off unless set to true', () => {
        expect(readAutoCreateContainer({})).toBe(false)
        expect(readAutoCreateContainer({ STORAGE_AUTO_CREATE_CONTAINER: 'TRUE' })).toBe(true)
    })
})

describe('readMinioConfig', () => {
    it('keeps the defaults of the former s3client', () => {
        expect(readMinioConfig({})).toEqual({
            bucket: 'panda-files',
            endPoint: 'localhost',
            port: 9000,
            useSSL: false,
            accessKey: '12345678',
            secretKey: '12345678',
        })
    })

    it('falls back through the per-environment key names', () => {
        const config = readMinioConfig({
            MINIO_ACCESS_KEY_TEST: 'test-access',
            MINIO_ACCESS_KEY_PROD: 'prod-access',
            MINIO_SECRET_KEY_DEV: 'dev-secret',
        })

        expect(config.accessKey).toBe('test-access')
        expect(config.secretKey).toBe('dev-secret')
    })

    it('reads endpoint, port, SSL and bucket', () => {
        expect(
            readMinioConfig({
                MINIO_ENDPOINT: 'minio-main',
                MINIO_PORT: '9443',
                MINIO_USE_SSL: 'True',
                MINIO_BUCKET_NAME: 'panda-dev',
            }),
        ).toMatchObject({ endPoint: 'minio-main', port: 9443, useSSL: true, bucket: 'panda-dev' })
    })
})

describe('readAzureBlobConfig', () => {
    it('requires a connection string or an account URL', () => {
        expect(() => readAzureBlobConfig({})).toThrow(
            'AZURE_STORAGE_CONNECTION_STRING or AZURE_STORAGE_ACCOUNT_URL',
        )
    })

    it('reads a connection string (Azurite)', () => {
        expect(
            readAzureBlobConfig({ AZURE_STORAGE_CONNECTION_STRING: 'UseDevelopmentStorage=true' }),
        ).toEqual({
            containerName: 'panda-files',
            connectionString: 'UseDevelopmentStorage=true',
            accountUrl: undefined,
        })
    })

    it('reads an account URL and container (managed identity)', () => {
        expect(
            readAzureBlobConfig({
                AZURE_STORAGE_ACCOUNT_URL: 'https://pandadev.blob.core.windows.net',
                AZURE_STORAGE_CONTAINER_NAME: 'panda-dev',
            }),
        ).toEqual({
            containerName: 'panda-dev',
            connectionString: undefined,
            accountUrl: 'https://pandadev.blob.core.windows.net',
        })
    })
})

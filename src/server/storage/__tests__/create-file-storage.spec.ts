/**
 * @jest-environment node
 */
import { AzureBlobFileStorage } from '../azure-blob-file-storage'
import { createFileStorage } from '../index'
import { MinioFileStorage } from '../minio-file-storage'

jest.mock('@/server/logger', () => ({
    __esModule: true,
    default: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}))

describe('createFileStorage', () => {
    it('uses MinIO when STORAGE_PROVIDER is not set', () => {
        const storage = createFileStorage({ MINIO_BUCKET_NAME: 'panda-dev' })

        expect(storage).toBeInstanceOf(MinioFileStorage)
        expect(storage.container).toBe('panda-dev')
    })

    it('uses Azure Blob with a connection string', () => {
        const storage = createFileStorage({
            STORAGE_PROVIDER: 'azure',
            AZURE_STORAGE_CONNECTION_STRING: 'UseDevelopmentStorage=true',
            AZURE_STORAGE_CONTAINER_NAME: 'panda-dev',
        })

        expect(storage).toBeInstanceOf(AzureBlobFileStorage)
        expect(storage.container).toBe('panda-dev')
    })

    it('uses Azure Blob with managed identity when only the account URL is set', () => {
        const storage = createFileStorage({
            STORAGE_PROVIDER: 'azure',
            AZURE_STORAGE_ACCOUNT_URL: 'https://pandadev.blob.core.windows.net',
        })

        expect(storage).toBeInstanceOf(AzureBlobFileStorage)
        expect(storage.container).toBe('panda-files')
    })

    it('fails fast when Azure is selected without credentials', () => {
        expect(() => createFileStorage({ STORAGE_PROVIDER: 'azure' })).toThrow(
            'AZURE_STORAGE_CONNECTION_STRING or AZURE_STORAGE_ACCOUNT_URL',
        )
    })
})

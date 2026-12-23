import type { BlobGetPropertiesResponse, BlobItem, ContainerClient } from '@azure/storage-blob'
import { createHash } from 'crypto'
import type { Readable } from 'stream'

import type { FileMetadata, FileStorage, PutOptions, StoredObject } from './file-storage'
import { toHeaderSafeMetadata } from './metadata-values'
import { normalizeKey, normalizePrefix } from './storage-keys'
import { streamToBuffer } from './stream-to-buffer'

const isNotFound = (error: unknown): boolean =>
    !!error && typeof error === 'object' && (error as { statusCode?: number }).statusCode === 404

const nullIfNotFound = async <T>(operation: Promise<T>): Promise<T | null> => {
    try {
        return await operation
    } catch (error) {
        if (isNotFound(error)) return null
        throw error
    }
}

/**
 * Only `name` and `tags`, with header-safe values. Azure rejects metadata keys that are
 * not C# identifiers (`content-type`) and values outside printable ASCII.
 */
export const toAzureMetadata = (metadata: FileMetadata): Record<string, string> => {
    const { name, tags } = toHeaderSafeMetadata(metadata)
    return { ...(name && { name }), ...(tags && { tags }) }
}

const fromAzureMetadata = (metadata: Record<string, string> | undefined): FileMetadata => ({
    name: metadata?.name,
    tags: metadata?.tags,
})

const md5Hex = (md5: Uint8Array | undefined): string | undefined =>
    md5 && md5.length > 0 ? Buffer.from(md5).toString('hex') : undefined

const DEFAULT_CONTENT_TYPE = 'application/octet-stream'

const fromProperties = (key: string, properties: BlobGetPropertiesResponse): StoredObject => ({
    key,
    size: properties.contentLength ?? 0,
    lastModified: properties.lastModified ?? new Date(0),
    contentType: properties.contentType || DEFAULT_CONTENT_TYPE,
    metadata: fromAzureMetadata(properties.metadata),
    contentMd5: md5Hex(properties.contentMD5),
})

const fromBlobItem = (item: BlobItem): StoredObject => ({
    key: item.name,
    size: item.properties.contentLength ?? 0,
    lastModified: item.properties.lastModified,
    contentType: item.properties.contentType || DEFAULT_CONTENT_TYPE,
    metadata: fromAzureMetadata(item.metadata),
    contentMd5: md5Hex(item.properties.contentMD5),
})

export class AzureBlobFileStorage implements FileStorage {
    readonly provider = 'azure' as const
    readonly container: string

    constructor(private readonly containerClient: ContainerClient) {
        this.container = containerClient.containerName
    }

    async put(key: string, body: Buffer, { contentType, metadata }: PutOptions): Promise<void> {
        await this.containerClient.getBlockBlobClient(normalizeKey(key)).uploadData(body, {
            blobHTTPHeaders: {
                blobContentType: contentType,
                // Stored with the blob, so the migration can verify content by MD5.
                blobContentMD5: createHash('md5').update(body).digest(),
            },
            metadata: toAzureMetadata(metadata),
        })
    }

    async stat(key: string): Promise<StoredObject | null> {
        const normalizedKey = normalizeKey(key)
        const properties = await nullIfNotFound(
            this.containerClient.getBlobClient(normalizedKey).getProperties(),
        )
        return properties ? fromProperties(normalizedKey, properties) : null
    }

    async get(key: string): Promise<Readable | null> {
        const response = await nullIfNotFound(
            this.containerClient.getBlobClient(normalizeKey(key)).download(),
        )
        if (!response) return null
        if (!response.readableStreamBody) {
            throw new Error(`Azure returned no body for ${key}`)
        }
        return response.readableStreamBody as Readable
    }

    async remove(key: string): Promise<void> {
        await this.containerClient
            .getBlobClient(normalizeKey(key))
            .deleteIfExists({ deleteSnapshots: 'include' })
    }

    async list(prefix: string): Promise<StoredObject[]> {
        const objects: StoredObject[] = []
        const items = this.containerClient.listBlobsFlat({
            prefix: normalizePrefix(prefix),
            includeMetadata: true,
        })
        for await (const item of items) {
            objects.push(fromBlobItem(item))
        }
        return objects
    }

    /**
     * Copies through the app instead of a server-side Copy Blob, so it works the same with
     * shared-key and managed-identity auth. Copies here are a handful of system images.
     */
    async copy(sourceKey: string, destinationKey: string): Promise<void> {
        const source = await this.stat(sourceKey)
        const content = await this.get(sourceKey)
        if (!source || !content) {
            throw Object.assign(new Error(`Object not found: ${sourceKey}`), { statusCode: 404 })
        }
        await this.put(destinationKey, await streamToBuffer(content), {
            contentType: source.contentType,
            metadata: source.metadata,
        })
    }

    async setMetadata(key: string, metadata: FileMetadata): Promise<void> {
        await this.containerClient
            .getBlobClient(normalizeKey(key))
            .setMetadata(toAzureMetadata(metadata))
    }

    containerExists(): Promise<boolean> {
        return this.containerClient.exists()
    }

    async createContainerIfMissing(): Promise<void> {
        // No `access` option: the container is private, like the MinIO buckets.
        await this.containerClient.createIfNotExists()
    }
}

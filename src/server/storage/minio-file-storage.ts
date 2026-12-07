import type { BucketItem, BucketItemStat, Client, ItemBucketMetadata } from 'minio'
import type { Readable } from 'stream'

import type { FileMetadata, FileStorage, PutOptions, StoredObject } from './file-storage'
import { mapWithConcurrency } from './map-with-concurrency'
import { toHeaderSafeMetadata } from './metadata-values'
import { normalizeKey, normalizePrefix } from './storage-keys'
import { streamToBuffer } from './stream-to-buffer'

/** Parallel `statObject` calls when listing - S3 listings carry no user metadata. */
const STAT_CONCURRENCY = 16

const MD5_HEX = /^[0-9a-f]{32}$/i

interface S3ErrorLike {
    code?: string
    statusCode?: number
}

export const isMinioNotFound = (error: unknown): boolean => {
    if (!error || typeof error !== 'object') return false
    const { code, statusCode } = error as S3ErrorLike
    return code === 'NotFound' || code === 'NoSuchKey' || statusCode === 404
}

const nullIfNotFound = async <T>(operation: Promise<T>): Promise<T | null> => {
    try {
        return await operation
    } catch (error) {
        if (isMinioNotFound(error)) return null
        throw error
    }
}

/** minio-js lowercases metadata keys and strips the `x-amz-meta-` prefix. */
const readMetadataValue = (metaData: ItemBucketMetadata, key: string): string | undefined => {
    const value = metaData[key]
    return value === undefined || value === null ? undefined : String(value)
}

/** Multipart uploads have `<md5>-<parts>` ETags, which are not a content MD5. */
const md5FromEtag = (etag: string | undefined): string | undefined =>
    etag && MD5_HEX.test(etag) ? etag.toLowerCase() : undefined

export const toStoredObject = (key: string, stat: BucketItemStat): StoredObject => ({
    key,
    size: stat.size,
    lastModified: stat.lastModified,
    contentType: readMetadataValue(stat.metaData, 'content-type') ?? 'application/octet-stream',
    metadata: {
        name: readMetadataValue(stat.metaData, 'name'),
        tags: readMetadataValue(stat.metaData, 'tags'),
    },
    contentMd5: md5FromEtag(stat.etag),
})

/** minio-js sends `name` and `tags` as `x-amz-meta-name` / `x-amz-meta-tags`. */
const toMinioMetadata = (contentType: string, metadata: FileMetadata): ItemBucketMetadata => ({
    'Content-Type': contentType,
    ...toHeaderSafeMetadata(metadata),
})

const isObjectItem = (item: BucketItem): item is Extract<BucketItem, { name: string }> =>
    typeof item.name === 'string' && item.name.length > 0

export class MinioFileStorage implements FileStorage {
    readonly provider = 'minio' as const

    constructor(
        private readonly client: Client,
        readonly container: string,
    ) {}

    async put(key: string, body: Buffer, { contentType, metadata }: PutOptions): Promise<void> {
        await this.client.putObject(
            this.container,
            normalizeKey(key),
            body,
            body.length,
            toMinioMetadata(contentType, metadata),
        )
    }

    async stat(key: string): Promise<StoredObject | null> {
        const normalizedKey = normalizeKey(key)
        const stat = await nullIfNotFound(this.client.statObject(this.container, normalizedKey))
        return stat ? toStoredObject(normalizedKey, stat) : null
    }

    get(key: string): Promise<Readable | null> {
        return nullIfNotFound(this.client.getObject(this.container, normalizeKey(key)))
    }

    async remove(key: string): Promise<void> {
        await this.client.removeObject(this.container, normalizeKey(key))
    }

    async list(prefix: string): Promise<StoredObject[]> {
        const keys = await this.listKeys(normalizePrefix(prefix))
        const objects = await mapWithConcurrency(keys, STAT_CONCURRENCY, key => this.stat(key))
        // An object deleted between the listing and its stat is simply gone.
        return objects.filter((object): object is StoredObject => object !== null)
    }

    async copy(sourceKey: string, destinationKey: string): Promise<void> {
        // Server-side copy; content type and user metadata are copied along.
        await this.client.copyObject(
            this.container,
            normalizeKey(destinationKey),
            `/${this.container}/${normalizeKey(sourceKey)}`,
        )
    }

    async setMetadata(key: string, metadata: FileMetadata): Promise<void> {
        // S3 metadata is immutable, so the object is rewritten with the new metadata.
        const current = await this.stat(key)
        const content = await this.get(key)
        if (!current || !content) {
            throw Object.assign(new Error(`Object not found: ${key}`), { code: 'NotFound' })
        }
        await this.put(key, await streamToBuffer(content), {
            contentType: current.contentType,
            metadata,
        })
    }

    containerExists(): Promise<boolean> {
        return this.client.bucketExists(this.container)
    }

    async createContainerIfMissing(): Promise<void> {
        if (!(await this.containerExists())) {
            await this.client.makeBucket(this.container)
        }
    }

    private listKeys(prefix: string): Promise<string[]> {
        return new Promise((resolve, reject) => {
            const keys: string[] = []
            const stream = this.client.listObjectsV2(this.container, prefix, true)
            stream.on('data', item => {
                if (isObjectItem(item)) keys.push(item.name)
            })
            stream.on('error', reject)
            stream.on('end', () => resolve(keys))
        })
    }
}

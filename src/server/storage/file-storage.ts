import type { Readable } from 'stream'

export type StorageProvider = 'minio' | 'azure'

/**
 * User metadata stored next to each object. Values are stored as given: the files
 * API URI-encodes `name` and each tag before writing, and decodes them on read.
 */
export interface FileMetadata {
    /** Original file name, URI-encoded by the files API. */
    name?: string
    /** Comma-separated list of URI-encoded tags. */
    tags?: string
}

export interface StoredObject {
    /** Normalised key: no leading slash, single slashes, e.g. `system/<uid>/images/<id>`. */
    key: string
    size: number
    lastModified: Date
    contentType: string
    metadata: FileMetadata
    /** Hex MD5 of the content when the backend knows it (not for multipart uploads). */
    contentMd5?: string
}

export interface PutOptions {
    contentType: string
    metadata: FileMetadata
}

/**
 * Object storage used by the files API. Keys are normalised by every implementation,
 * so `/system/a` and `system/a` always address the same object - MinIO does that
 * implicitly, Azure Blob does not.
 */
export interface FileStorage {
    readonly provider: StorageProvider
    /** Bucket (MinIO) or container (Azure) name - for logs. */
    readonly container: string

    put(key: string, body: Buffer, options: PutOptions): Promise<void>
    /** Object properties, or `null` when the object does not exist. */
    stat(key: string): Promise<StoredObject | null>
    /** Object content, or `null` when the object does not exist. */
    get(key: string): Promise<Readable | null>
    /** Deletes the object; succeeds when it does not exist. */
    remove(key: string): Promise<void>
    /** All objects under the prefix (recursive), with their metadata. */
    list(prefix: string): Promise<StoredObject[]>
    /** Copies content, content type and metadata. */
    copy(sourceKey: string, destinationKey: string): Promise<void>
    /** Replaces the user metadata, keeping content and content type. */
    setMetadata(key: string, metadata: FileMetadata): Promise<void>
    /** Whether the bucket/container exists. */
    containerExists(): Promise<boolean>
    /** Creates the bucket/container when missing. For local setups and tests. */
    createContainerIfMissing(): Promise<void>
}

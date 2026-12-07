import { createHash } from 'crypto'
import { Readable } from 'stream'

import type { FileMetadata, FileStorage, PutOptions, StoredObject } from '../file-storage'
import { toHeaderSafeMetadata } from '../metadata-values'
import { normalizeKey, normalizePrefix } from '../storage-keys'

interface Entry {
    body: Buffer
    contentType: string
    metadata: FileMetadata
    lastModified: Date
}

/** Test double that follows the FileStorage contract (see file-storage.contract.spec.ts). */
export class InMemoryFileStorage implements FileStorage {
    readonly provider = 'minio' as const
    private readonly entries = new Map<string, Entry>()
    private exists = true

    constructor(readonly container = 'in-memory') {}

    async put(key: string, body: Buffer, { contentType, metadata }: PutOptions): Promise<void> {
        this.entries.set(normalizeKey(key), {
            body: Buffer.from(body),
            contentType,
            metadata: toHeaderSafeMetadata(metadata),
            lastModified: new Date(),
        })
    }

    async stat(key: string): Promise<StoredObject | null> {
        const normalizedKey = normalizeKey(key)
        const entry = this.entries.get(normalizedKey)
        return entry ? this.toStoredObject(normalizedKey, entry) : null
    }

    async get(key: string): Promise<Readable | null> {
        const entry = this.entries.get(normalizeKey(key))
        return entry ? Readable.from([entry.body]) : null
    }

    async remove(key: string): Promise<void> {
        this.entries.delete(normalizeKey(key))
    }

    async list(prefix: string): Promise<StoredObject[]> {
        const normalizedPrefix = normalizePrefix(prefix)
        return [...this.entries]
            .filter(([key]) => key.startsWith(normalizedPrefix))
            .map(([key, entry]) => this.toStoredObject(key, entry))
    }

    async copy(sourceKey: string, destinationKey: string): Promise<void> {
        const entry = this.entries.get(normalizeKey(sourceKey))
        if (!entry)
            throw Object.assign(new Error(`Object not found: ${sourceKey}`), { code: 'NotFound' })
        this.entries.set(normalizeKey(destinationKey), { ...entry, lastModified: new Date() })
    }

    async setMetadata(key: string, metadata: FileMetadata): Promise<void> {
        const normalizedKey = normalizeKey(key)
        const entry = this.entries.get(normalizedKey)
        if (!entry) throw Object.assign(new Error(`Object not found: ${key}`), { code: 'NotFound' })
        this.entries.set(normalizedKey, {
            ...entry,
            metadata: toHeaderSafeMetadata(metadata),
            lastModified: new Date(),
        })
    }

    async containerExists(): Promise<boolean> {
        return this.exists
    }

    async createContainerIfMissing(): Promise<void> {
        this.exists = true
    }

    private toStoredObject(key: string, entry: Entry): StoredObject {
        return {
            key,
            size: entry.body.length,
            lastModified: entry.lastModified,
            contentType: entry.contentType,
            metadata: { ...entry.metadata },
            contentMd5: createHash('md5').update(entry.body).digest('hex'),
        }
    }
}

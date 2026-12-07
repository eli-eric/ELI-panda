/**
 * @jest-environment node
 *
 * MinIO → Azure Blob migration. Runs in-memory → in-memory always, and MinIO → Azure
 * Blob (Azurite) when both STORAGE_IT_* backends are configured - see test-backends.ts.
 */
import { createHash, randomBytes } from 'crypto'
import { Readable } from 'stream'

import type { FileStorage, StoredObject } from '../file-storage'
import { migrateFileStorage, verifyFileStorage } from '../migration'
import { streamToBuffer } from '../stream-to-buffer'
import type { TestBackend } from '../testing/test-backends'
import {
    configuredAzureBackend,
    configuredMinioBackend,
    inMemoryBackend,
} from '../testing/test-backends'

jest.setTimeout(60_000)

const isDefined = <T>(value: T | undefined): value is T => value !== undefined

const migrationPairs = () => {
    const minio = configuredMinioBackend()
    const azure = configuredAzureBackend()
    return [
        { name: 'in-memory → in-memory', source: inMemoryBackend, target: inMemoryBackend },
        minio && azure ? { name: 'MinIO → Azure Blob', source: minio, target: azure } : undefined,
    ].filter(isDefined)
}

/** MD5 of the stored content: compares large bodies without Jest's per-byte diff. */
const contentMd5 = async (storage: FileStorage, key: string) =>
    createHash('md5')
        .update(await streamToBuffer((await storage.get(key)) as Readable))
        .digest('hex')

const seedLikeProduction = async (storage: FileStorage) => {
    await storage.put('catalogue/c1/images/i1', Buffer.from('jpeg bytes'), {
        contentType: 'image/jpeg',
        metadata: { name: encodeURIComponent('Díl 1.jpg'), tags: 'spare,ELI' },
    })
    await storage.put('catalogue/c1/image-small/i1', Buffer.from('png bytes'), {
        contentType: 'image/png',
        metadata: { name: encodeURIComponent('Díl 1.jpg'), tags: 'spare,ELI' },
    })
    await storage.put('order/o1/files/f1', Buffer.from('%PDF order'), {
        contentType: 'application/pdf',
        metadata: { name: encodeURIComponent('Objednávka č. 7.pdf') },
    })
    await storage.put('system/s1/files/big', randomBytes(1_500_000), {
        contentType: 'application/octet-stream',
        metadata: { name: 'dump.bin' },
    })
}

const SEEDED_KEYS = [
    'catalogue/c1/image-small/i1',
    'catalogue/c1/images/i1',
    'order/o1/files/f1',
    'system/s1/files/big',
]

describe.each(migrationPairs())(
    'migration $name',
    ({ source: sourceBackend, target: targetBackend }) => {
        let source: FileStorage
        let target: FileStorage
        const cleanups: (() => Promise<void>)[] = []

        beforeEach(async () => {
            const created = await Promise.all([sourceBackend.create(), targetBackend.create()])
            ;[source, target] = created.map(({ storage }) => storage)
            cleanups.push(...created.map(({ cleanup }) => cleanup))
            await seedLikeProduction(source)
        })
        afterEach(async () => {
            await Promise.all(cleanups.splice(0).map(cleanup => cleanup()))
        })

        it('dry run reports what it would copy and writes nothing', async () => {
            const report = await migrateFileStorage(source, target, { dryRun: true })

            expect(report.copied.sort()).toEqual(SEEDED_KEYS)
            expect(report.sourceObjects).toBe(4)
            expect(await target.list('')).toEqual([])
        })

        it('copies content, content type and metadata, and verifies clean', async () => {
            const report = await migrateFileStorage(source, target)

            expect(report.failed).toEqual([])
            expect(report.copied.sort()).toEqual(SEEDED_KEYS)
            for (const key of SEEDED_KEYS) {
                expect(await contentMd5(target, key)).toBe(await contentMd5(source, key))
                const [from, to] = await Promise.all([source.stat(key), target.stat(key)])
                expect(to).toMatchObject({
                    contentType: from?.contentType,
                    metadata: from?.metadata,
                })
            }
            expect(await verifyFileStorage(source, target)).toEqual({
                checked: 4,
                differences: [],
                extra: [],
            })
        })

        it('is idempotent: a second pass copies nothing', async () => {
            await migrateFileStorage(source, target)

            const second = await migrateFileStorage(source, target)

            expect(second.copied).toEqual([])
            expect(second.unchanged).toBe(4)
        })

        it('copies again a file renamed after the first pass', async () => {
            await migrateFileStorage(source, target)
            await source.setMetadata('order/o1/files/f1', { name: 'renamed.pdf', tags: 'x' })

            const second = await migrateFileStorage(source, target)

            expect(second.copied).toEqual(['order/o1/files/f1'])
            expect((await target.stat('order/o1/files/f1'))?.metadata).toEqual({
                name: 'renamed.pdf',
                tags: 'x',
            })
        })

        it('reports files deleted from the source and prunes them on request', async () => {
            await migrateFileStorage(source, target)
            await source.remove('catalogue/c1/images/i1')

            expect((await verifyFileStorage(source, target)).extra).toEqual([
                'catalogue/c1/images/i1',
            ])
            const final = await migrateFileStorage(source, target, { prune: true })

            expect(final.pruned).toEqual(['catalogue/c1/images/i1'])
            expect(await target.stat('catalogue/c1/images/i1')).toBeNull()
            expect((await verifyFileStorage(source, target)).extra).toEqual([])
        })

        it('limits the migration to a prefix', async () => {
            const report = await migrateFileStorage(source, target, { prefix: 'catalogue/' })

            expect(report.copied.sort()).toEqual([
                'catalogue/c1/image-small/i1',
                'catalogue/c1/images/i1',
            ])
            expect(await target.stat('order/o1/files/f1')).toBeNull()
        })
    },
)

/** A read-only source holding objects exactly as given - e.g. raw legacy metadata. */
const fixedSource = (objects: (StoredObject & { body: Buffer })[]): FileStorage => {
    const unsupported = () => Promise.reject(new Error('read-only source'))
    const toStored = (object: StoredObject): StoredObject => ({
        key: object.key,
        size: object.size,
        lastModified: object.lastModified,
        contentType: object.contentType,
        metadata: object.metadata,
        contentMd5: object.contentMd5,
    })
    return {
        provider: 'minio',
        container: 'legacy',
        list: async prefix => objects.filter(o => o.key.startsWith(prefix)).map(toStored),
        stat: async key => {
            const found = objects.find(o => o.key === key)
            return found ? toStored(found) : null
        },
        get: async key => {
            const found = objects.find(o => o.key === key)
            return found ? Readable.from([found.body]) : null
        },
        put: unsupported,
        remove: unsupported,
        copy: unsupported,
        setMetadata: unsupported,
        containerExists: async () => true,
        createContainerIfMissing: async () => {},
    }
}

const legacyObject = (overrides: Partial<StoredObject> = {}) => {
    const body = Buffer.from('legacy order file')
    return {
        key: 'order/o9/files/legacy',
        size: body.length,
        lastModified: new Date(),
        contentType: 'application/pdf',
        metadata: { name: 'Faktura č. 1 – Měření.pdf' },
        contentMd5: createHash('md5').update(body).digest('hex'),
        body,
        ...overrides,
    }
}

const targets: TestBackend[] = [inMemoryBackend, configuredAzureBackend()].filter(isDefined)

describe.each(targets)('migration of legacy objects into $name', targetBackend => {
    let target: FileStorage
    let cleanup: () => Promise<void>

    beforeEach(async () => {
        ;({ storage: target, cleanup } = await targetBackend.create())
    })
    afterEach(() => cleanup())

    it('keeps raw non-ASCII names readable as the same name', async () => {
        // The old Go importer stored order file names without URI-encoding them.
        const source = fixedSource([legacyObject()])

        const report = await migrateFileStorage(source, target)

        expect(report.failed).toEqual([])
        const migrated = await target.stat('order/o9/files/legacy')
        expect(decodeURIComponent(migrated?.metadata.name ?? '')).toBe('Faktura č. 1 – Měření.pdf')
        expect((await verifyFileStorage(source, target)).differences).toEqual([])
    })

    it('refuses to copy content that does not match the source MD5', async () => {
        const source = fixedSource([
            legacyObject({ contentMd5: createHash('md5').update('other').digest('hex') }),
        ])

        const report = await migrateFileStorage(source, target)

        expect(report.copied).toEqual([])
        expect(report.failed).toEqual([
            { key: 'order/o9/files/legacy', error: 'content does not match the source MD5' },
        ])
        expect(await target.stat('order/o9/files/legacy')).toBeNull()
    })
})

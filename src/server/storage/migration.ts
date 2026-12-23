import { createHash } from 'crypto'

import type { FileStorage, StoredObject } from './file-storage'
import { mapWithConcurrency } from './map-with-concurrency'
import { toHeaderSafeMetadata } from './metadata-values'
import { streamToBuffer } from './stream-to-buffer'

export type ObjectDifference = 'missing' | 'size' | 'md5' | 'content-type' | 'metadata'

/**
 * Why the target copy differs from the source, or `null` when it matches. Metadata is
 * compared too, so a file renamed after the first pass is copied again on the next one.
 */
export const compareObjects = (
    source: StoredObject,
    target: StoredObject | undefined,
): ObjectDifference | null => {
    if (!target) return 'missing'
    if (source.size !== target.size) return 'size'
    if (source.contentMd5 && target.contentMd5 && source.contentMd5 !== target.contentMd5) {
        return 'md5'
    }
    if (source.contentType !== target.contentType) return 'content-type'
    const expected = toHeaderSafeMetadata(source.metadata)
    const sameName = (expected.name ?? '') === (target.metadata.name ?? '')
    const sameTags = (expected.tags ?? '') === (target.metadata.tags ?? '')
    return sameName && sameTags ? null : 'metadata'
}

export interface MigrationOptions {
    prefix?: string
    /** Report what would change without writing anything. */
    dryRun?: boolean
    /** Delete target objects that no longer exist in the source (deleted since a previous pass). */
    prune?: boolean
    concurrency?: number
    onProgress?: (done: number, total: number) => void
}

export interface MigrationReport {
    sourceObjects: number
    sourceBytes: number
    unchanged: number
    /** Keys copied (or, in a dry run, keys that would be copied). */
    copied: string[]
    /** Keys deleted from the target (or, in a dry run, that would be deleted). */
    pruned: string[]
    failed: { key: string; error: string }[]
}

const md5Hex = (body: Buffer) => createHash('md5').update(body).digest('hex')

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error))

const copyObject = async (source: FileStorage, target: FileStorage, object: StoredObject) => {
    const content = await source.get(object.key)
    if (!content) throw new Error('deleted from the source during the migration')

    const body = await streamToBuffer(content)
    if (body.length !== object.size) {
        throw new Error(`read ${body.length} bytes, expected ${object.size}`)
    }
    if (object.contentMd5 && md5Hex(body) !== object.contentMd5) {
        throw new Error('content does not match the source MD5')
    }

    await target.put(object.key, body, {
        contentType: object.contentType,
        metadata: object.metadata,
    })
}

/** Copies every object under `prefix` that is missing or different in the target. */
export const migrateFileStorage = async (
    source: FileStorage,
    target: FileStorage,
    {
        prefix = '',
        dryRun = false,
        prune = false,
        concurrency = 4,
        onProgress,
    }: MigrationOptions = {},
): Promise<MigrationReport> => {
    const [sourceObjects, targetObjects] = await Promise.all([
        source.list(prefix),
        target.list(prefix),
    ])
    const targetByKey = new Map(targetObjects.map(object => [object.key, object]))
    const sourceKeys = new Set(sourceObjects.map(object => object.key))

    const toCopy = sourceObjects.filter(
        object => compareObjects(object, targetByKey.get(object.key)) !== null,
    )
    const toPrune = prune
        ? targetObjects.filter(object => !sourceKeys.has(object.key)).map(object => object.key)
        : []

    const report: MigrationReport = {
        sourceObjects: sourceObjects.length,
        sourceBytes: sourceObjects.reduce((sum, object) => sum + object.size, 0),
        unchanged: sourceObjects.length - toCopy.length,
        copied: [],
        pruned: [],
        failed: [],
    }

    if (dryRun) {
        return { ...report, copied: toCopy.map(object => object.key), pruned: toPrune }
    }

    let done = 0
    await mapWithConcurrency(toCopy, concurrency, async object => {
        try {
            await copyObject(source, target, object)
            report.copied.push(object.key)
        } catch (error) {
            report.failed.push({ key: object.key, error: errorMessage(error) })
        }
        onProgress?.(++done, toCopy.length)
    })

    for (const key of toPrune) {
        try {
            await target.remove(key)
            report.pruned.push(key)
        } catch (error) {
            report.failed.push({ key, error: `prune failed: ${errorMessage(error)}` })
        }
    }

    return report
}

export interface VerificationReport {
    checked: number
    differences: { key: string; difference: ObjectDifference }[]
    /** In the target but not in the source. */
    extra: string[]
}

/** Compares source and target listings: keys, sizes, MD5 where known, content type, metadata. */
export const verifyFileStorage = async (
    source: FileStorage,
    target: FileStorage,
    prefix = '',
): Promise<VerificationReport> => {
    const [sourceObjects, targetObjects] = await Promise.all([
        source.list(prefix),
        target.list(prefix),
    ])
    const targetByKey = new Map(targetObjects.map(object => [object.key, object]))
    const sourceKeys = new Set(sourceObjects.map(object => object.key))

    const differences = sourceObjects.flatMap(object => {
        const difference = compareObjects(object, targetByKey.get(object.key))
        return difference ? [{ key: object.key, difference }] : []
    })

    return {
        checked: sourceObjects.length,
        differences,
        extra: targetObjects.filter(object => !sourceKeys.has(object.key)).map(o => o.key),
    }
}

/**
 * Copies PANDA files from MinIO to Azure Blob Storage (ELIPANDA-509).
 *
 * Source: the MINIO_* variables the app uses. Target: the AZURE_STORAGE_* variables.
 * Without --execute nothing is written: the run only reports what it would copy.
 * Safe to re-run: objects that already match (size, MD5, content type, metadata) are
 * skipped. An executed run ends with a verification pass.
 *
 *   yarn storage:migrate --env-file .env.migration                # dry run
 *   yarn storage:migrate --env-file .env.migration --execute      # copy
 *   yarn storage:migrate --env-file .env.migration --execute --prune   # final sync
 *   yarn storage:migrate --env-file .env.migration --verify       # compare only
 *
 * See docs/technical/file-storage.md for the full runbook.
 */
/* eslint-disable no-console -- a CLI: stdout is its interface */
import { writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'

import type { FileStorage } from '../../src/server/storage'
import { createAzureBlobFileStorage, createMinioFileStorage } from '../../src/server/storage'
import type { MigrationReport, VerificationReport } from '../../src/server/storage/migration'
import { migrateFileStorage, verifyFileStorage } from '../../src/server/storage/migration'
import { readAzureBlobConfig, readMinioConfig } from '../../src/server/storage/storage-config'

const LISTED_KEYS_LIMIT = 50

const { values: args } = parseArgs({
    options: {
        'env-file': { type: 'string' },
        prefix: { type: 'string', default: '' },
        execute: { type: 'boolean', default: false },
        prune: { type: 'boolean', default: false },
        verify: { type: 'boolean', default: false },
        'create-container': { type: 'boolean', default: false },
        concurrency: { type: 'string', default: '4' },
        report: { type: 'string' },
        help: { type: 'boolean', default: false },
    },
})

const USAGE = `Usage: yarn storage:migrate [--env-file <path>] [--prefix <prefix>]
                           [--execute] [--prune] [--verify] [--create-container]
                           [--concurrency <n>] [--report <file.json>]`

const printKeys = (title: string, keys: string[]) => {
    if (keys.length === 0) return
    console.log(`\n${title} (${keys.length}):`)
    keys.slice(0, LISTED_KEYS_LIMIT).forEach(key => console.log(`  ${key}`))
    if (keys.length > LISTED_KEYS_LIMIT) console.log(`  … ${keys.length - LISTED_KEYS_LIMIT} more`)
}

const formatBytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MiB`

const printMigration = (report: MigrationReport, dryRun: boolean) => {
    const verb = dryRun ? 'would copy' : 'copied'
    console.log(
        `\nSource objects: ${report.sourceObjects} (${formatBytes(report.sourceBytes)}) | ` +
            `unchanged: ${report.unchanged} | ${verb}: ${report.copied.length} | ` +
            `${dryRun ? 'would prune' : 'pruned'}: ${report.pruned.length} | failed: ${report.failed.length}`,
    )
    printKeys(dryRun ? 'Would copy' : 'Copied', report.copied)
    printKeys(dryRun ? 'Would prune' : 'Pruned', report.pruned)
    printKeys(
        'FAILED',
        report.failed.map(({ key, error }) => `${key}: ${error}`),
    )
}

const printVerification = (report: VerificationReport) => {
    console.log(
        `\nVerify: ${report.checked} source objects | differences: ${report.differences.length} | ` +
            `only in target: ${report.extra.length}`,
    )
    printKeys(
        'Differences',
        report.differences.map(({ key, difference }) => `${key}: ${difference}`),
    )
    printKeys('Only in target (deleted from source? use --prune)', report.extra)
}

/** Objects only in the target were deleted from MinIO; after the switch they would reappear. */
const isClean = (report: VerificationReport) =>
    report.differences.length === 0 && report.extra.length === 0

const ensureContainers = async (source: FileStorage, target: FileStorage) => {
    if (!(await source.containerExists())) {
        throw new Error(`Source bucket "${source.container}" does not exist`)
    }
    if (args['create-container']) await target.createContainerIfMissing()
    if (!(await target.containerExists())) {
        throw new Error(
            `Target container "${target.container}" does not exist (use --create-container)`,
        )
    }
}

const main = async (): Promise<number> => {
    if (args.help) {
        console.log(USAGE)
        return 0
    }
    if (args['env-file']) process.loadEnvFile(args['env-file'])

    const concurrency = Number.parseInt(args.concurrency, 10)
    if (!Number.isInteger(concurrency) || concurrency < 1) {
        console.error(`--concurrency must be a positive integer\n${USAGE}`)
        return 2
    }

    const source = createMinioFileStorage(readMinioConfig())
    const target = createAzureBlobFileStorage(readAzureBlobConfig())
    await ensureContainers(source, target)

    const prefix = args.prefix
    console.log(`\nMinIO "${source.container}" → Azure "${target.container}", prefix "${prefix}"`)

    if (args.verify) {
        const verification = await verifyFileStorage(source, target, prefix)
        printVerification(verification)
        if (args.report) writeFileSync(args.report, JSON.stringify({ verification }, null, 2))
        return isClean(verification) ? 0 : 1
    }

    const dryRun = !args.execute
    if (dryRun) console.log('DRY RUN - nothing is written. Add --execute to copy.')

    const migration = await migrateFileStorage(source, target, {
        prefix,
        dryRun,
        prune: args.prune,
        concurrency,
        onProgress: (done, total) => {
            if (done % 100 === 0 || done === total) console.log(`  ${done}/${total}`)
        },
    })
    printMigration(migration, dryRun)

    const verification = dryRun ? undefined : await verifyFileStorage(source, target, prefix)
    if (verification) printVerification(verification)
    if (args.report)
        writeFileSync(args.report, JSON.stringify({ migration, verification }, null, 2))

    const clean = migration.failed.length === 0 && (!verification || isClean(verification))
    return clean ? 0 : 1
}

main().then(
    code => process.exit(code),
    error => {
        console.error(error instanceof Error ? error.message : error)
        process.exit(1)
    },
)

import type { FileMetadata } from './file-storage'

const PRINTABLE_ASCII = /^[\x20-\x7E]*$/

/**
 * Metadata travels as HTTP headers, and Azure only accepts printable ASCII values. The
 * files API URI-encodes names and tags itself, but objects written by the old Go
 * importer carry raw names such as `Měření.pdf`. Those are URI-encoded here; the files
 * API decodes every value on read, so the name it shows does not change.
 */
export const toHeaderSafeValue = (value: string): string =>
    PRINTABLE_ASCII.test(value) ? value : encodeURIComponent(value)

/** Header-safe `name` and `tags`; empty values are dropped. */
export const toHeaderSafeMetadata = (metadata: FileMetadata): FileMetadata => {
    const result: FileMetadata = {}
    if (metadata.name) result.name = toHeaderSafeValue(metadata.name)
    if (metadata.tags) result.tags = toHeaderSafeValue(metadata.tags)
    return result
}

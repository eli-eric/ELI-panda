/**
 * The files API builds keys both with and without a leading slash
 * (`/system/<uid>/images/<id>` vs `system/<uid>/images/<id>`). MinIO treats them as the
 * same object; Azure Blob stores `/system/...` as a different blob. Every adapter runs
 * keys through these helpers so both backends see one canonical form.
 */

const collapseSlashes = (value: string) => value.replace(/\/{2,}/g, '/')
const stripLeadingSlashes = (value: string) => value.replace(/^\/+/, '')

/** Canonical object key: no leading or trailing slash, no empty segments. */
export const normalizeKey = (key: string): string => {
    const normalized = stripLeadingSlashes(collapseSlashes(key)).replace(/\/+$/, '')
    if (!normalized) {
        throw new Error(`Invalid storage key: "${key}"`)
    }
    return normalized
}

/**
 * Canonical list prefix: no leading slash, no empty segments. A trailing slash is kept,
 * because `system/a/image/` must not also match `system/a/image-small/`.
 */
export const normalizePrefix = (prefix: string): string =>
    stripLeadingSlashes(collapseSlashes(prefix))

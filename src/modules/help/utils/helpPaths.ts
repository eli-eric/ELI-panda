/**
 * Pure path helpers for the in-app user manual (`/help`).
 *
 * A "doc path" is a POSIX path relative to `docs/user-guide/`, e.g.
 * `orders/workflows/marking-delivered.md`. Kept free of `node:path` so the
 * same code runs in the browser (link rewriting) and at build time.
 */

export const HELP_BASE_PATH = '/help'

const MARKDOWN_EXTENSION = '.md'
const README_FILE = 'README.md'
const SKIPPED_DIRS = ['_template']

const isMarkdownFile = (docPath: string): boolean => docPath.endsWith(MARKDOWN_EXTENSION)

const isInSkippedDir = (segments: string[]): boolean =>
    segments.some(segment => SKIPPED_DIRS.includes(segment))

/** `orders/workflows/x.md` → `['orders', 'workflows', 'x']`; `README.md` maps to its folder. */
export const docPathToSlug = (docPath: string): string[] | null => {
    const segments = docPath.split('/').filter(Boolean)
    if (!isMarkdownFile(docPath) || isInSkippedDir(segments)) return null

    const fileName = segments.pop() as string
    if (fileName === README_FILE) return segments

    return [...segments, fileName.slice(0, -MARKDOWN_EXTENSION.length)]
}

export const slugToHref = (slug: string[]): string =>
    slug.length === 0 ? HELP_BASE_PATH : `${HELP_BASE_PATH}/${slug.join('/')}`

export type HelpHref =
    | { kind: 'internal'; href: string }
    | { kind: 'anchor'; href: string }
    | { kind: 'external'; href: string }
    | { kind: 'unavailable' }

const UNAVAILABLE: HelpHref = { kind: 'unavailable' }
const EXTERNAL_PROTOCOL = /^(https?:|mailto:)/i
const ANY_PROTOCOL = /^[a-z][a-z0-9+.-]*:/i

/** `//host/path` would leave the app — never treat it as an internal route. */
const isProtocolRelative = (href: string): boolean => /^[/\\]{2}/.test(href)

const dirnameSegments = (docPath: string): string[] =>
    docPath.split('/').filter(Boolean).slice(0, -1)

/**
 * Resolves `target` relative to the folder of `docPath`.
 * Returns `null` when the result escapes the user-guide root.
 */
export const resolveRelativeDocPath = (target: string, docPath: string): string | null => {
    const segments = dirnameSegments(docPath)
    for (const part of target.split('/')) {
        if (part === '' || part === '.') continue
        if (part !== '..') {
            segments.push(part)
            continue
        }
        if (segments.length === 0) return null
        segments.pop()
    }
    return segments.join('/')
}

const splitHash = (href: string): [string, string] => {
    const hashIndex = href.indexOf('#')
    return hashIndex === -1 ? [href, ''] : [href.slice(0, hashIndex), href.slice(hashIndex)]
}

const isFolderLink = (target: string): boolean => target.endsWith('/')

const hasExtension = (target: string): boolean => /\.[^/]+$/.test(target)

/** Tells whether a doc path (relative to `docs/user-guide/`) exists. */
export type HasHelpDoc = (docPath: string) => boolean

const toLinkedDocPath = (target: string, resolved: string, hasDoc?: HasHelpDoc): string => {
    const folderReadme = resolved ? `${resolved}/${README_FILE}` : README_FILE
    if (isFolderLink(target)) return folderReadme
    if (!hasExtension(target) && (!hasDoc || hasDoc(folderReadme))) return folderReadme
    return resolved
}

const resolveRelativeLink = (href: string, docPath: string, hasDoc?: HasHelpDoc): HelpHref => {
    const [target, hash] = splitHash(href)
    const resolved = resolveRelativeDocPath(target, docPath)
    if (resolved === null) return UNAVAILABLE

    const linkedDocPath = toLinkedDocPath(target, resolved, hasDoc)
    const slug = docPathToSlug(linkedDocPath)
    if (!slug || (hasDoc && !hasDoc(linkedDocPath))) return UNAVAILABLE

    return { kind: 'internal', href: `${slugToHref(slug)}${hash}` }
}

/** Maps a link found in `docPath` to where it should point inside the app. */
export const resolveHelpHref = (href: string, docPath: string, hasDoc?: HasHelpDoc): HelpHref => {
    // react-markdown blanks unsafe URLs (e.g. `javascript:`) before they reach us
    if (href.trim() === '') return UNAVAILABLE
    if (href.startsWith('#')) return { kind: 'anchor', href }
    if (EXTERNAL_PROTOCOL.test(href)) return { kind: 'external', href }
    if (ANY_PROTOCOL.test(href) || isProtocolRelative(href)) return UNAVAILABLE
    if (href.startsWith('/')) return { kind: 'internal', href }

    return resolveRelativeLink(href, docPath, hasDoc)
}

import { resolveRelativeDocPath } from './helpPaths'

/** Public URL prefix the user-guide images are copied to (see `scripts/copy-help-images.cjs`). */
export const HELP_IMAGES_BASE_PATH = '/help-images'

const PLACEHOLDER_LINE =
    /^\s*(>\s*)*([-*+]\s+|\d+[.)]\s+)?`?\[(SCREENSHOT|VIDEO) PLACEHOLDER:.*\]`?\s*$/
const FENCE_LINE = /^\s*(```|~~~)/
const IMAGES_DIR = 'images'
const IMAGE_EXTENSION = /\.(png|jpe?g|gif|webp|svg)$/i
const HTTPS_URL = /^https:\/\//i

const isPlaceholderLine = (line: string): boolean => PLACEHOLDER_LINE.test(line)

/**
 * Removes lines that consist only of a `[SCREENSHOT PLACEHOLDER: …]` /
 * `[VIDEO PLACEHOLDER: …]` box (plain, as a code span, in a quote or as a list
 * item). Mentions inside
 * a sentence and anything inside fenced code blocks are kept.
 */
export const stripPlaceholders = (markdown: string): string => {
    let isInFence = false

    return markdown
        .split('\n')
        .filter(line => {
            if (FENCE_LINE.test(line)) isInFence = !isInFence
            return isInFence || !isPlaceholderLine(line)
        })
        .join('\n')
}

const isAllowedImagePath = (resolvedPath: string): boolean => {
    const segments = resolvedPath.split('/')
    return segments.at(-2) === IMAGES_DIR && IMAGE_EXTENSION.test(resolvedPath)
}

/**
 * Maps an image `src` found in `docPath` to its public copy. Only relative
 * paths into an `images/` folder inside the user guide are allowed; anything
 * else (traversal outside the guide, absolute paths, other schemes) is `null`.
 */
export const resolveHelpImageSrc = (src: string, docPath: string): string | null => {
    if (HTTPS_URL.test(src)) return src
    if (src.startsWith('/') || src.includes(':')) return null

    const resolved = resolveRelativeDocPath(src, docPath)
    if (!resolved || !isAllowedImagePath(resolved)) return null

    return `${HELP_IMAGES_BASE_PATH}/${resolved}`
}

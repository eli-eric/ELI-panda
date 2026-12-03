#!/usr/bin/env node
/**
 * Copies user-guide screenshots (`docs/user-guide/<any>/images/*`) into
 * `public/help-images/` (same relative layout) so the in-app manual (`/help`)
 * can show them. Runs as `prebuild` / `predev`; the output is git-ignored.
 */
const fs = require('node:fs')
const path = require('node:path')

const IMAGE_EXTENSION = /\.(png|jpe?g|gif|webp|svg)$/i
const SKIPPED_DIRS = ['_template']

const listFiles = (dir, prefix = '') =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name
        if (entry.isDirectory()) {
            return SKIPPED_DIRS.includes(entry.name)
                ? []
                : listFiles(path.join(dir, entry.name), relativePath)
        }
        return entry.isFile() ? [relativePath] : []
    })

const isGuideImage = relativePath => {
    const segments = relativePath.split('/')
    return segments.at(-2) === 'images' && IMAGE_EXTENSION.test(relativePath)
}

/** @returns {string[]} the copied paths, relative to `sourceRoot` */
const copyHelpImages = (sourceRoot, targetRoot) => {
    fs.rmSync(targetRoot, { recursive: true, force: true })
    const images = listFiles(sourceRoot).filter(isGuideImage)
    images.forEach(relativePath => {
        const target = path.join(targetRoot, relativePath)
        fs.mkdirSync(path.dirname(target), { recursive: true })
        fs.copyFileSync(path.join(sourceRoot, relativePath), target)
    })
    return images
}

module.exports = { copyHelpImages }

if (require.main === module) {
    const root = path.join(__dirname, '..')
    const copied = copyHelpImages(
        path.join(root, 'docs', 'user-guide'),
        path.join(root, 'public', 'help-images'),
    )
    // eslint-disable-next-line no-console
    console.log(`[help] copied ${copied.length} user-guide images to public/help-images`)
}

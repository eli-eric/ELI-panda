/**
 * Build-time loader for the in-app user manual. Reads `docs/user-guide/**.md`
 * from disk — only call it from `getStaticProps` / `getStaticPaths` (Node).
 */
import fs from 'node:fs'
import path from 'node:path'

import { stripPlaceholders } from '../utils/helpContent'
import type { HelpDocMeta, HelpNavItem, HelpNavTree } from '../utils/helpNav'
import {
    buildHelpBreadcrumb,
    buildHelpNavTree,
    extractLinkedDocPaths,
    extractTitle,
} from '../utils/helpNav'
import { docPathToSlug } from '../utils/helpPaths'

export const HELP_DOCS_ROOT = path.join(process.cwd(), 'docs', 'user-guide')

export interface HelpPageData {
    docPath: string
    markdown: string
    /** Every rendered doc path — lets the client mark links to missing docs as unavailable. */
    docPaths: string[]
    nav: HelpNavTree
    breadcrumb: HelpNavItem[]
}

const listFilesRecursive = (dir: string, prefix = ''): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name
        if (entry.isDirectory()) return listFilesRecursive(path.join(dir, entry.name), relativePath)
        return entry.isFile() ? [relativePath] : []
    })

const readDoc = (docPath: string, root: string): string =>
    fs.readFileSync(path.join(root, docPath), 'utf8')

const toDocMeta = (docPath: string, root: string): HelpDocMeta | null => {
    const slug = docPathToSlug(docPath)
    if (!slug) return null
    const markdown = readDoc(docPath, root)
    return {
        docPath,
        slug,
        title: extractTitle(markdown, slug.at(-1) ?? 'User guide'),
        linkedDocPaths: extractLinkedDocPaths(markdown, docPath),
    }
}

export const listHelpDocs = (root: string = HELP_DOCS_ROOT): HelpDocMeta[] =>
    listFilesRecursive(root)
        .sort()
        .map(docPath => toDocMeta(docPath, root))
        .filter((doc): doc is HelpDocMeta => doc !== null)

const isSameSlug = (a: string[], b: string[]): boolean => a.join('/') === b.join('/')

export const loadHelpPage = (
    slug: string[],
    root: string = HELP_DOCS_ROOT,
): HelpPageData | null => {
    const docs = listHelpDocs(root)
    const doc = docs.find(candidate => isSameSlug(candidate.slug, slug))
    if (!doc) return null

    const nav = buildHelpNavTree(docs)
    return {
        docPath: doc.docPath,
        markdown: stripPlaceholders(readDoc(doc.docPath, root)),
        docPaths: docs.map(candidate => candidate.docPath),
        nav,
        breadcrumb: buildHelpBreadcrumb(nav, slug),
    }
}

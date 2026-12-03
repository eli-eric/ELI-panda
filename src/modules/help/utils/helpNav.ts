import { resolveRelativeDocPath, slugToHref } from './helpPaths'

export interface HelpDocMeta {
    /** Path relative to `docs/user-guide/`, e.g. `orders/README.md`. */
    docPath: string
    slug: string[]
    title: string
    /** Docs this one links to, in order of appearance (used to order a module's workflows). */
    linkedDocPaths?: string[]
}

export interface HelpNavItem {
    title: string
    href: string
}

export interface HelpNavSection extends HelpNavItem {
    items: HelpNavItem[]
}

export interface HelpNavTree {
    /** Docs at the guide root (the guide README first). */
    general: HelpNavItem[]
    /** One section per module folder, titled by the module README H1. */
    modules: HelpNavSection[]
}

const H1_LINE = /^#\s+(.+?)\s*#*\s*$/
const FENCE_LINE = /^\s*(```|~~~)/

export const extractTitle = (markdown: string, fallback: string): string => {
    let isInFence = false
    for (const line of markdown.split('\n')) {
        if (FENCE_LINE.test(line)) isInFence = !isInFence
        const match = isInFence ? null : H1_LINE.exec(line)
        if (match) return match[1]
    }
    return fallback
}

const MARKDOWN_LINK = /\]\(([^)\s]+)\)/g
const ABSOLUTE_OR_PROTOCOL = /^([a-z][a-z0-9+.-]*:|\/|#)/i

/** Relative `.md` links of a doc, resolved to doc paths, in order of first appearance. */
export const extractLinkedDocPaths = (markdown: string, docPath: string): string[] => {
    const linked = Array.from(markdown.matchAll(MARKDOWN_LINK), match => match[1])
        .filter(href => !ABSOLUTE_OR_PROTOCOL.test(href))
        .map(href => resolveRelativeDocPath(href.split('#')[0], docPath))
        .filter((path): path is string => Boolean(path?.endsWith('.md')))
    return Array.from(new Set(linked))
}

const toNavItem = ({ slug, title }: HelpDocMeta): HelpNavItem => ({
    title,
    href: slugToHref(slug),
})

const byTitle = (a: HelpNavItem, b: HelpNavItem): number => a.title.localeCompare(b.title)

const isRootDoc = (doc: HelpDocMeta): boolean => doc.slug.length <= 1 && !isModuleReadme(doc)

const isModuleReadme = (doc: HelpDocMeta): boolean =>
    doc.slug.length === 1 && doc.docPath.endsWith('/README.md')

const isGuideReadme = (item: HelpNavItem): boolean => item.href === slugToHref([])

const linkRank = (readme: HelpDocMeta, doc: HelpDocMeta): number => {
    const index = readme.linkedDocPaths?.indexOf(doc.docPath) ?? -1
    return index === -1 ? Number.MAX_SAFE_INTEGER : index
}

/** README link order first, then alphabetical for workflows the README does not link. */
const byReadmeOrder =
    (readme: HelpDocMeta) =>
    (a: HelpDocMeta, b: HelpDocMeta): number =>
        linkRank(readme, a) - linkRank(readme, b) || a.title.localeCompare(b.title)

const buildModuleSection = (readme: HelpDocMeta, docs: HelpDocMeta[]): HelpNavSection => ({
    ...toNavItem(readme),
    items: docs
        .filter(doc => doc.slug.length > 1 && doc.slug[0] === readme.slug[0])
        .sort(byReadmeOrder(readme))
        .map(toNavItem),
})

export const buildHelpNavTree = (docs: HelpDocMeta[]): HelpNavTree => {
    const general = docs.filter(isRootDoc).map(toNavItem).sort(byTitle)
    const guideReadme = general.filter(isGuideReadme)

    return {
        general: [...guideReadme, ...general.filter(item => !isGuideReadme(item))],
        modules: docs
            .filter(isModuleReadme)
            .map(readme => buildModuleSection(readme, docs))
            .sort(byTitle),
    }
}

const findByHref = (items: HelpNavItem[], href: string): HelpNavItem | undefined =>
    items.find(item => item.href === href)

export const buildHelpBreadcrumb = (tree: HelpNavTree, slug: string[]): HelpNavItem[] => {
    const crumbs = [findByHref(tree.general, slugToHref([]))]
    const moduleSection = tree.modules.find(
        section => section.href === slugToHref(slug.slice(0, 1)),
    )
    const href = slugToHref(slug)

    if (moduleSection) crumbs.push(moduleSection, findByHref(moduleSection.items, href))
    else if (slug.length > 0) crumbs.push(findByHref(tree.general, href))

    return crumbs
        .filter((crumb): crumb is HelpNavItem => Boolean(crumb))
        .map(({ title, href: crumbHref }) => ({ title, href: crumbHref }))
}

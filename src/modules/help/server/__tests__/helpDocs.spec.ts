/**
 * @jest-environment node
 */
import { listHelpDocs, loadHelpPage } from '../helpDocs'

describe('listHelpDocs (real docs/user-guide)', () => {
    const docs = listHelpDocs()

    it('finds the guide README, a module README and a workflow', () => {
        const slugs = docs.map(doc => doc.slug.join('/'))

        expect(slugs).toContain('')
        expect(slugs).toContain('orders')
        expect(slugs).toContain('orders/workflows/marking-delivered')
    })

    it('skips the _template folder', () => {
        expect(docs.some(doc => doc.docPath.startsWith('_template/'))).toBe(false)
    })

    it('gives every doc a unique slug and a title from its H1', () => {
        const slugs = docs.map(doc => doc.slug.join('/'))

        expect(new Set(slugs).size).toBe(slugs.length)
        expect(docs.find(doc => doc.docPath === 'catalogue/README.md')?.title).toBe('Catalogue')
    })
})

describe('loadHelpPage', () => {
    it('returns the doc, nav and breadcrumb for a slug', () => {
        const page = loadHelpPage(['orders'])

        expect(page?.docPath).toBe('orders/README.md')
        expect(page?.markdown).toContain('# Orders')
        expect(page?.breadcrumb.map(crumb => crumb.href)).toEqual(['/help', '/help/orders'])
        expect(page?.nav.modules.length).toBeGreaterThan(5)
    })

    it('orders module workflows as the module README links them', () => {
        const page = loadHelpPage(['orders'])
        const readmeOrder = Array.from(
            (page?.markdown ?? '').matchAll(/\]\(\.\/workflows\/([^)#]+)\.md/g),
            match => `/help/orders/workflows/${match[1]}`,
        ).filter((href, index, all) => all.indexOf(href) === index)
        const navOrder = page?.nav.modules
            .find(section => section.href === '/help/orders')
            ?.items.map(item => item.href)

        expect(readmeOrder.length).toBeGreaterThan(1)
        expect(navOrder?.slice(0, readmeOrder.length)).toEqual(readmeOrder)
    })

    it('lists every doc path so links to missing docs can be detected', () => {
        const page = loadHelpPage([])

        expect(page?.docPaths).toContain('orders/README.md')
        expect(page?.docPaths).not.toContain('_template/workflow.template.md')
    })

    it('strips screenshot placeholders from the markdown', () => {
        const page = loadHelpPage(['getting-around'])

        expect(page?.markdown).not.toMatch(/^\[SCREENSHOT PLACEHOLDER/m)
    })

    it('returns null for an unknown slug', () => {
        expect(loadHelpPage(['does-not-exist'])).toBeNull()
    })
})

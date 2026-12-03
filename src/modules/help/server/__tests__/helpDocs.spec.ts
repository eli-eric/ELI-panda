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

    it('strips screenshot placeholders from the markdown', () => {
        const page = loadHelpPage(['getting-around'])

        expect(page?.markdown).not.toMatch(/^\[SCREENSHOT PLACEHOLDER/m)
    })

    it('returns null for an unknown slug', () => {
        expect(loadHelpPage(['does-not-exist'])).toBeNull()
    })
})

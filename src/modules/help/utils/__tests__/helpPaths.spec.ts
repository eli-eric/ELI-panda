import { docPathToSlug, resolveHelpHref, slugToHref } from '../helpPaths'

describe('docPathToSlug', () => {
    it.each([
        ['README.md', []],
        ['getting-around.md', ['getting-around']],
        ['orders/README.md', ['orders']],
        ['orders/workflows/marking-delivered.md', ['orders', 'workflows', 'marking-delivered']],
    ])('maps %s to %j', (docPath, slug) => {
        expect(docPathToSlug(docPath)).toEqual(slug)
    })

    it.each([
        '_template/README.template.md',
        '_template/workflow.template.md',
        'orders/images/orders-list.png',
        'orders/notes.txt',
    ])('skips %s', docPath => {
        expect(docPathToSlug(docPath)).toBeNull()
    })
})

describe('slugToHref', () => {
    it('maps the root slug to /help', () => {
        expect(slugToHref([])).toBe('/help')
    })

    it('joins nested slugs under /help', () => {
        expect(slugToHref(['orders', 'workflows', 'marking-delivered'])).toBe(
            '/help/orders/workflows/marking-delivered',
        )
    })
})

describe('resolveHelpHref', () => {
    const WORKFLOW = 'orders/workflows/adding-order-lines.md'

    it('rewrites a sibling workflow link', () => {
        expect(resolveHelpHref('./adding-service-lines.md', WORKFLOW)).toEqual({
            kind: 'internal',
            href: '/help/orders/workflows/adding-service-lines',
        })
    })

    it('rewrites a parent README link with its anchor', () => {
        expect(resolveHelpHref('../README.md#access--responsibilities', WORKFLOW)).toEqual({
            kind: 'internal',
            href: '/help/orders#access--responsibilities',
        })
    })

    it('rewrites a cross-module link', () => {
        expect(
            resolveHelpHref('../../catalogue/workflows/managing-categories.md', WORKFLOW),
        ).toEqual({ kind: 'internal', href: '/help/catalogue/workflows/managing-categories' })
    })

    it('rewrites the guide root README to /help', () => {
        expect(resolveHelpHref('../../README.md', WORKFLOW)).toEqual({
            kind: 'internal',
            href: '/help',
        })
    })

    it('rewrites links from the root README', () => {
        expect(resolveHelpHref('./getting-around.md', 'README.md')).toEqual({
            kind: 'internal',
            href: '/help/getting-around',
        })
        expect(resolveHelpHref('./systemHierarchy/README.md', 'README.md')).toEqual({
            kind: 'internal',
            href: '/help/systemHierarchy',
        })
    })

    it('resolves a folder link to its README', () => {
        expect(resolveHelpHref('./orders/', 'README.md')).toEqual({
            kind: 'internal',
            href: '/help/orders',
        })
    })

    it('resolves a folder link without trailing slash when the folder has a README', () => {
        const hasDoc = (docPath: string) => docPath === 'orders/README.md'
        expect(resolveHelpHref('./orders', 'README.md', hasDoc)).toEqual({
            kind: 'internal',
            href: '/help/orders',
        })
        expect(resolveHelpHref('./orders#key-concepts', 'README.md', hasDoc)).toEqual({
            kind: 'internal',
            href: '/help/orders#key-concepts',
        })
        expect(resolveHelpHref('./zones', 'README.md', hasDoc)).toEqual({ kind: 'unavailable' })
    })

    it('keeps same-page anchors', () => {
        expect(resolveHelpHref('#limitations', WORKFLOW)).toEqual({
            kind: 'anchor',
            href: '#limitations',
        })
    })

    it('marks absolute URLs and mailto as external', () => {
        expect(resolveHelpHref('https://example.com/x', WORKFLOW)).toEqual({
            kind: 'external',
            href: 'https://example.com/x',
        })
        expect(resolveHelpHref('mailto:panda@eli-laser.eu', WORKFLOW)).toEqual({
            kind: 'external',
            href: 'mailto:panda@eli-laser.eu',
        })
    })

    it.each([
        ['../technical/local-development.md#running', 'README.md'],
        ['../../../technical/app-architecture.md', WORKFLOW],
        ['./_template/', 'README.md'],
        ['./_template/workflow.template.md', 'README.md'],
        ['./images/orders-list.png', 'orders/README.md'],
        ['javascript:alert(1)', 'README.md'],
        ['//evil.example.com/x', 'README.md'],
        ['', 'orders/workflows/a.md'],
        ['   ', 'orders/workflows/a.md'],
    ])('marks %s (from %s) as unavailable', (href, docPath) => {
        expect(resolveHelpHref(href, docPath)).toEqual({ kind: 'unavailable' })
    })
})

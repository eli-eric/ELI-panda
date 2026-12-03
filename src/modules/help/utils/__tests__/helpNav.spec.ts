import type { HelpDocMeta } from '../helpNav'
import { buildHelpBreadcrumb, buildHelpNavTree, extractTitle } from '../helpNav'

const doc = (docPath: string, slug: string[], title: string): HelpDocMeta => ({
    docPath,
    slug,
    title,
})

const DOCS: HelpDocMeta[] = [
    doc(
        'orders/workflows/marking-delivered.md',
        ['orders', 'workflows', 'marking-delivered'],
        'Marking lines delivered',
    ),
    doc('README.md', [], 'ELI PANDA — user guide'),
    doc('orders/README.md', ['orders'], 'Orders & Order Items'),
    doc('catalogue/README.md', ['catalogue'], 'Catalogue'),
    doc('getting-around.md', ['getting-around'], 'Getting around the app'),
    doc(
        'orders/workflows/adding-order-lines.md',
        ['orders', 'workflows', 'adding-order-lines'],
        'Adding order lines',
    ),
]

describe('extractTitle', () => {
    it('returns the first H1', () => {
        expect(extractTitle('Intro\n\n# Orders & Order Items\n\n## Access', 'x')).toBe(
            'Orders & Order Items',
        )
    })

    it('ignores headings inside fenced code', () => {
        expect(extractTitle('```\n# not a title\n```\n# Real', 'x')).toBe('Real')
    })

    it('falls back when there is no H1', () => {
        expect(extractTitle('## Only H2', 'fallback')).toBe('fallback')
    })
})

describe('buildHelpNavTree', () => {
    const tree = buildHelpNavTree(DOCS)

    it('puts root docs first, the guide README leading', () => {
        expect(tree.general).toEqual([
            { title: 'ELI PANDA — user guide', href: '/help' },
            { title: 'Getting around the app', href: '/help/getting-around' },
        ])
    })

    it('groups modules by folder, titled by their README H1, sorted by title', () => {
        expect(tree.modules.map(m => [m.title, m.href])).toEqual([
            ['Catalogue', '/help/catalogue'],
            ['Orders & Order Items', '/help/orders'],
        ])
    })

    it('lists module workflows sorted by title', () => {
        expect(tree.modules[1].items).toEqual([
            { title: 'Adding order lines', href: '/help/orders/workflows/adding-order-lines' },
            { title: 'Marking lines delivered', href: '/help/orders/workflows/marking-delivered' },
        ])
    })
})

describe('buildHelpBreadcrumb', () => {
    const tree = buildHelpNavTree(DOCS)

    it('is just the guide root on /help', () => {
        expect(buildHelpBreadcrumb(tree, [])).toEqual([
            { title: 'ELI PANDA — user guide', href: '/help' },
        ])
    })

    it('adds the module and the workflow', () => {
        expect(buildHelpBreadcrumb(tree, ['orders', 'workflows', 'marking-delivered'])).toEqual([
            { title: 'ELI PANDA — user guide', href: '/help' },
            { title: 'Orders & Order Items', href: '/help/orders' },
            { title: 'Marking lines delivered', href: '/help/orders/workflows/marking-delivered' },
        ])
    })

    it('handles root-level docs', () => {
        expect(buildHelpBreadcrumb(tree, ['getting-around'])).toEqual([
            { title: 'ELI PANDA — user guide', href: '/help' },
            { title: 'Getting around the app', href: '/help/getting-around' },
        ])
    })
})

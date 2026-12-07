import type { HelpNavItem, HelpNavTree } from '../../utils/helpNav'

export const NAV: HelpNavTree = {
    general: [
        { title: 'ELI PANDA — user guide', href: '/help' },
        { title: 'Getting around the app', href: '/help/getting-around' },
    ],
    modules: [
        {
            title: 'Systems Overview',
            href: '/help/systems',
            items: [{ title: 'Exporting CSV', href: '/help/systems/workflows/exporting-csv' }],
        },
        {
            title: 'Systems Moving',
            href: '/help/systemsMoving',
            items: [
                { title: 'Moving a system', href: '/help/systemsMoving/workflows/moving-a-system' },
            ],
        },
    ],
}

export const BREADCRUMB: HelpNavItem[] = [
    { title: 'ELI PANDA — user guide', href: '/help' },
    { title: 'Systems Moving', href: '/help/systemsMoving' },
    { title: 'Moving a system', href: '/help/systemsMoving/workflows/moving-a-system' },
]

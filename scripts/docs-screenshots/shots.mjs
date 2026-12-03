// Declarative list of user-guide screenshots, consumed by capture.mjs.
//
// Each shot:
//   id           unique id, used with --only
//   file         output path relative to docs/user-guide/ (e.g. 'systems/images/x.png')
//   url          app path to open, or (targets) => path for data-dependent shots
//   steps        optional async (page, h) => {}; h = { settle, byTestId, rightClick, goto, api, targets }
//   clip         optional selector (or list of selectors, unioned) to crop to; default viewport
//   padding      optional px around the clip (default 12)
//   keepPointer  optional; keep the mouse where steps left it (for hover tooltips)
//   showToasts   optional; don't hide toasts (for shots that document a toast)
//
// Shots run against the dev stack, but every response is anonymised by capture.mjs (see
// anonymize.mjs), so only fake names, codes and people are rendered. findTargets() picks
// suitable systems through the API once per run (real uids, never rendered). Steps never
// save anything: they open menus and dialogs and stop before Save / Create / Continue.
// Anything typed into a field is a fake value.

import { FAKE_SYSTEM_NAME } from './anonymize.mjs'

const MENU = '[role="menu"]'
const DIALOG = '[role="dialog"]'
const TREE_NODE = '[data-testid^="tree-node-"]:not([data-testid^="tree-node-direct-leaves-"])'
const LEAVES_TABLE = '[data-testid="system-hierarchy-leaves-table"]'
const LEAVES_TOOLBAR = '[data-testid="leaves-toolbar"]'
const DETAIL_HEADER = '[data-testid="system-hierarchy-detail-header"]'
const GRAPH_NODE = '[data-testid="system-node"]'

const pageQuery = { pagination: { page: 1, pageSize: 200 } }
const levelFilter = level => [{ id: 'systemLevel', name: 'systemLevel', value: [level] }]
const parentOf = system => system?.parentPath?.at(-1)?.uid

// Finds demo systems for data-dependent shots. Returns uids (or undefined when not found).
export async function findTargets({ api }) {
    const lists = await Promise.all(
        ['SUBSYSTEMS_AND_PARTS', 'KEY_SYSTEMS', 'TECHNOLOGY_UNIT'].map(level =>
            api('/systems', { ...pageQuery, columnFilter: levelFilter(level) })
                .then(response => response.data ?? [])
                .catch(() => []),
        ),
    )
    const systems = lists.flat()
    const withItem = systems.find(system => system.physicalItem?.uid && system.parentPath?.length)
    // The list may not carry spare counts; fall back to the detail of each system.
    const hasSpareInfo = system =>
        system.sparesIn > 0 || system.sparesOut > 0 || system.statistics?.sparePartsCount > 0 || system.statistics?.sparesForCount > 0
    if (!systems.some(hasSpareInfo)) {
        for (let index = 0; index < Math.min(systems.length, 400); index += 20) {
            const batch = systems.slice(index, index + 20)
            const details = await Promise.all(
                batch.map(system => api(`/system/${system.uid}`).catch(() => undefined)),
            )
            details.forEach((detail, offset) => {
                batch[offset].statistics = detail?.statistics
            })
            if (systems.some(s => s.statistics?.sparePartsCount > 0) && systems.some(s => s.statistics?.sparesForCount > 0)) break
        }
    }
    const sparesIn = system => system.sparesIn ?? system.statistics?.sparePartsCount ?? 0
    const sparesOut = system => system.sparesOut ?? system.statistics?.sparesForCount ?? 0
    const withSpares =
        systems.find(system => sparesIn(system) > 0 && system.physicalItem?.uid) ??
        systems.find(system => sparesIn(system) > 0)
    const spareFor = systems.find(system => sparesOut(system) > 0)
    const keySystem = lists[1].find(system => system.hasSubsystems)
    let withHistory
    for (const system of systems.slice(0, 40)) {
        const history = await api(`/system/${system.uid}/history`).catch(() => [])
        if (Array.isArray(history) && history.length >= 1) {
            withHistory = system.uid
            break
        }
    }
    const targets = {
        withHistory,
        candidates: systems.slice(0, 40).map(system => system.uid),
        keySystem: keySystem?.uid,
        spareFor: spareFor?.uid,
        withItem: withItem?.uid,
        withItemParent: parentOf(withItem),
        // Real name, never rendered or logged: shots turn it into its fake with h.fakeName().
        withItemName: withItem?.name,
        withSpares: withSpares?.uid,
    }
    const { withItemName, ...loggable } = targets
    console.log('  targets:', JSON.stringify({ ...loggable, candidates: systems.length }))
    return targets
}

const requireTarget = (targets, key) => {
    if (!targets[key]) throw new Error(`no demo system found for "${key}"`)
    return targets[key]
}

// --- helpers ------------------------------------------------------------------------------

const explorer = (leaf, tab) => `/systems/explorer?leaf=${leaf}${tab ? `&tab=${tab}` : ''}`

const firstTreeNode = page => page.locator(TREE_NODE).filter({ visible: true }).first()

const firstLeafRow = page => page.locator(`${LEAVES_TABLE} tbody tr`).filter({ visible: true }).first()

// Dev data has few engineering links, so the graph also shows parent-child links.
const showGraphWithSubsystems = async (page, h) => {
    await page.getByRole('button', { name: /All Relationships/ }).click()
    await page.getByRole('menuitemcheckbox', { name: /Has Subsystem/ }).click()
    await page.keyboard.press('Escape')
    await page.locator(GRAPH_NODE).first().waitFor({ timeout: 30_000 })
    await h.settle()
}

const openGraphNodeMenu = async (page, h) => {
    await showGraphWithSubsystems(page, h)
    await h.settle()
    await h.rightClick(page.locator(GRAPH_NODE).first())
}

const ROW_ACTIONS = 'tbody button[aria-haspopup="menu"]'
const openRowActions = async page => {
    await page.locator(ROW_ACTIONS).first().click()
}

const tickRows = async (page, tableIndex, count) => {
    const table = page.locator('table').nth(tableIndex)
    const boxes = table.locator('tbody [role="checkbox"]:not([disabled])')
    for (let index = 0; index < count; index += 1) {
        await boxes.nth(index).scrollIntoViewIfNeeded()
        await boxes.nth(index).click({ force: true, timeout: 10_000 })
    }
}

// Searches for the (fake) name of the first visible row, so the typed term is never real.
// The network layer translates it back to the real value before it reaches the API.
const searchFirstRowName = async (page, h, nth = 0) => {
    const rowText = await page.locator('table').nth(nth).locator('tbody tr').first().innerText()
    const fakeName = rowText.match(FAKE_SYSTEM_NAME)?.[0]
    if (!fakeName) throw new Error('no fake system name found in the first row')
    await page.getByPlaceholder(/search/i).filter({ visible: true }).nth(nth).fill(fakeName)
    await page.waitForTimeout(800)
    await h.settle()
}

// --- System Type Edit ---------------------------------------------------------------------

const selectFirstTypeGroup = async (page, h) => {
    await page.locator('div.group.cursor-pointer').first().click()
    await h.settle()
}

const systemTypeEdit = [
    {
        id: 'type-edit-type-menu',
        file: 'systemTypeEdit/images/type-edit-type-menu.png',
        url: '/system/type-edit',
        steps: async (page, h) => {
            await selectFirstTypeGroup(page, h)
            await page.getByRole('button', { name: 'System type actions' }).first().click()
        },
    },
    {
        id: 'type-edit-add-group-dialog',
        file: 'systemTypeEdit/images/add-group-dialog.png',
        url: '/system/type-edit',
        steps: async page => {
            await page.getByRole('button', { name: 'Add Group' }).click()
            await page.locator(`${DIALOG} input[name="name"]`).fill('Docs group A')
        },
        clip: DIALOG,
    },
    {
        id: 'type-edit-group-menu',
        file: 'systemTypeEdit/images/group-menu.png',
        url: '/system/type-edit',
        steps: async page => {
            await page.getByRole('button', { name: 'Group actions' }).first().click()
        },
        clip: [MENU, '[aria-label="Group actions"][data-state="open"]'],
        padding: 24,
    },
    {
        id: 'type-edit-add-type-dialog',
        file: 'systemTypeEdit/images/add-type-dialog.png',
        url: '/system/type-edit',
        steps: async (page, h) => {
            await selectFirstTypeGroup(page, h)
            await page.getByRole('button', { name: 'Add Type' }).click()
            await page.locator(`${DIALOG} input[name="name"]`).fill('Docs type A')
            await page.locator(`${DIALOG} input[name="code"]`).fill('DTA')
        },
        clip: DIALOG,
    },
    {
        id: 'type-edit-type-row-menu',
        file: 'systemTypeEdit/images/type-row-menu.png',
        url: '/system/type-edit',
        steps: async (page, h) => {
            await selectFirstTypeGroup(page, h)
            await page.getByRole('button', { name: 'System type actions' }).first().click()
        },
        clip: [MENU, '[aria-label="System type actions"][data-state="open"]'],
        padding: 24,
    },
    {
        id: 'type-edit-edit-type-dialog',
        file: 'systemTypeEdit/images/edit-type-dialog.png',
        url: '/system/type-edit',
        steps: async (page, h) => {
            await selectFirstTypeGroup(page, h)
            // Opens a type with a short, clean name (some real type names contain typos).
            const rows = page.locator('div.group:has([aria-label="System type actions"])')
            const names = await rows.locator('.font-medium').allInnerTexts()
            const clean = names.findIndex(name => /^[A-Z][a-z]+(?: [a-z]+){0,2}$/.test(name) && name.length <= 24)
            await rows.nth(Math.max(clean, 0)).getByRole('button', { name: 'System type actions' }).click()
            await page.getByRole('menuitem', { name: 'Edit Type' }).click()
            await h.settle()
        },
        clip: DIALOG,
    },
]

// --- Systems Overview ---------------------------------------------------------------------

const overview = [
    {
        id: 'overview-search',
        file: 'systems/images/overview-search.png',
        url: '/systems/overview',
        // The overview's search field opens the global search palette.
        steps: async (page, h) => {
            const rowText = await page.locator('table tbody tr').first().innerText()
            const fakeName = rowText.match(FAKE_SYSTEM_NAME)?.[0]
            if (!fakeName) throw new Error('no fake system name found in the first row')
            await h.byTestId('global-search-trigger').click()
            await page.locator('[cmdk-input], [role="dialog"] input').first().fill(fakeName)
            await page.waitForTimeout(1000)
            await h.settle()
        },
    },
    {
        id: 'overview-filter-sheet',
        file: 'systems/images/overview-filter-sheet.png',
        url: '/systems/overview',
        steps: async (page, h) => {
            await page.locator('button:has(svg.lucide-filter), button:has(svg.lucide-funnel)').first().click()
            await h.settle()
        },
    },
    {
        id: 'overview-export',
        file: 'systems/images/overview-export.png',
        url: `/systems/overview?filter=${encodeURIComponent(
            JSON.stringify(levelFilter('KEY_SYSTEMS')),
        )}`,
    },
    {
        id: 'overview-edit-sheet',
        file: 'systems/images/edit-system-sheet.png',
        url: '/systems/overview',
        steps: async (page, h) => {
            await page.locator('tbody').getByRole('button').filter({ has: page.locator('svg.lucide-pen-line, svg.lucide-square-pen, svg.lucide-edit') }).first().click()
            await page.locator('[data-testid="system-edit-sheet"]').waitFor()
            await h.settle()
        },
    },
    {
        id: 'overview-row-menu',
        file: 'systems/images/overview-row-menu.png',
        url: '/systems/overview',
        steps: async page => openRowActions(page),
        clip: [MENU, `${ROW_ACTIONS}[data-state="open"]`],
        padding: 24,
    },
]

// --- Systems Explorer ---------------------------------------------------------------------

const systemHierarchy = [
    {
        id: 'explorer-tree-dots',
        file: 'systemHierarchy/images/tree-direct-dot.png',
        url: '/systems/explorer',
        clip: '[data-testid="system-hierarchy-tree-panel"]',
    },
    {
        id: 'explorer-breadcrumb',
        file: 'systemHierarchy/images/breadcrumb.png',
        url: t => explorer(requireTarget(t, 'withItem'), 'detail'),
        clip: DETAIL_HEADER,
    },
    {
        id: 'explorer-direct-only',
        file: 'systemHierarchy/images/direct-only.png',
        url: t => `/systems/explorer?parent=${requireTarget(t, 'withItemParent')}&direct=1`,
        clip: '[data-testid="system-hierarchy-leaves-panel"]',
    },
    {
        id: 'explorer-leaves-toolbar',
        file: 'systemHierarchy/images/leaves-toolbar.png',
        url: t => `/systems/explorer?parent=${requireTarget(t, 'withItemParent')}`,
        clip: LEAVES_TOOLBAR,
    },
    {
        id: 'explorer-filters-applied',
        file: 'systemHierarchy/images/leaves-filters-applied.png',
        url: t =>
            `/systems/explorer?parent=${requireTarget(t, 'withItemParent')}&filter=${encodeURIComponent(
                JSON.stringify(levelFilter('SUBSYSTEMS_AND_PARTS')),
            )}`,
        clip: '[data-testid="system-hierarchy-leaves-panel"]',
    },
    {
        id: 'explorer-filter-sheet',
        file: 'systemHierarchy/images/leaves-filter-sheet.png',
        url: t => `/systems/explorer?parent=${requireTarget(t, 'withItemParent')}`,
        steps: async (page, h) => {
            await h.byTestId('leaves-toolbar-filter-btn').click()
            await h.settle()
        },
    },
    {
        id: 'explorer-tree-menu-create',
        file: 'systemHierarchy/images/tree-context-menu.png',
        url: '/systems/explorer',
        steps: async (page, h) => h.rightClick(firstTreeNode(page)),
        clip: [MENU, TREE_NODE],
        padding: 16,
    },
    {
        id: 'explorer-create-dialog',
        file: 'systemHierarchy/images/create-system-dialog.png',
        url: t => `/systems/explorer?parent=${requireTarget(t, 'withItemParent')}`,
        steps: async (page, h) => {
            await h.rightClick(firstLeafRow(page))
            await page.locator('[data-testid="context-create-system"]').filter({ visible: true }).click()
            await page.locator('[data-testid="create-system-name"]').fill('Cooling pump 3')
        },
        clip: DIALOG,
    },
    {
        id: 'explorer-create-dialog-folder',
        file: 'systemHierarchy/images/create-system-dialog-folder.png',
        url: t => `/systems/explorer?parent=${requireTarget(t, 'withItemParent')}`,
        steps: async (page, h) => {
            await h.rightClick(firstLeafRow(page))
            await page.locator('[data-testid="context-create-system"]').filter({ visible: true }).click()
            await page.locator('[data-testid="create-system-name"]').fill('Vacuum section B')
            await page.locator('[data-testid="create-system-is-tree-node"]').click()
        },
        clip: DIALOG,
    },
    {
        id: 'explorer-detail-tab',
        file: 'systemHierarchy/images/detail-tab.png',
        url: t => explorer(requireTarget(t, 'withItem'), 'detail'),
    },
    {
        id: 'explorer-folder-switch',
        file: 'systemHierarchy/images/folder-switch.png',
        url: t => explorer(requireTarget(t, 'withItem'), 'detail'),
        clip: '[data-testid="system-tree-node-switch"]',
        padding: 40,
    },
    {
        id: 'explorer-code-actions',
        file: 'systemHierarchy/images/system-code-actions.png',
        url: t => explorer(requireTarget(t, 'withItem'), 'detail'),
        clip: '[data-testid="system-code-generate"]',
        padding: 60,
    },
    {
        id: 'explorer-leaves-menu',
        file: 'systemHierarchy/images/leaves-context-menu.png',
        url: t => `/systems/explorer?parent=${requireTarget(t, 'withItemParent')}`,
        steps: async (page, h) => h.rightClick(firstLeafRow(page)),
    },
    {
        id: 'explorer-graph-menu',
        file: 'systemHierarchy/images/graph-node-menu.png',
        url: t => explorer(requireTarget(t, 'withItem'), 'graph'),
        steps: async (page, h) => openGraphNodeMenu(page, h),
    },
    {
        id: 'explorer-graph',
        file: 'systemHierarchy/images/graph-tab.png',
        url: t => explorer(requireTarget(t, 'withItem'), 'graph'),
        steps: async (page, h) => showGraphWithSubsystems(page, h),
    },
    {
        id: 'explorer-relationships',
        file: 'systemHierarchy/images/relationships-list.png',
        url: t => explorer(requireTarget(t, 'withSpares'), 'detail'),
        clip: '[data-testid="relationships"]',
    },
    {
        id: 'explorer-delete-relationship',
        file: 'systemHierarchy/images/delete-relationship-confirm.png',
        url: t => explorer(requireTarget(t, 'withSpares'), 'detail'),
        steps: async page => {
            await page
                .locator('[data-testid="relationships"] button')
                .filter({ has: page.locator('svg.lucide-trash-2, svg.lucide-trash') })
                .first()
                .click()
        },
        clip: DIALOG,
    },
    {
        id: 'explorer-tree-menu-delete',
        file: 'systemHierarchy/images/tree-context-menu-delete.png',
        url: '/systems/explorer',
        steps: async (page, h) => {
            await h.rightClick(firstTreeNode(page))
            await page.locator('[data-testid="context-delete-system"]').filter({ visible: true }).hover()
        },
        clip: [MENU, TREE_NODE],
        padding: 16,
        keepPointer: true,
    },
    {
        id: 'explorer-delete-confirm',
        file: 'systemHierarchy/images/delete-system-confirm.png',
        url: t => `/systems/explorer?parent=${requireTarget(t, 'withItemParent')}`,
        steps: async (page, h) => {
            await h.rightClick(firstLeafRow(page))
            await page.locator('[data-testid="context-delete-system"]').filter({ visible: true }).click()
        },
        clip: DIALOG,
    },
    {
        id: 'explorer-tree-menu-copy',
        file: 'systemHierarchy/images/tree-context-menu-copy.png',
        url: '/systems/explorer',
        steps: async (page, h) => {
            await h.rightClick(firstTreeNode(page))
            await page.locator('[data-testid="context-copy-system"]').filter({ visible: true }).hover()
        },
        clip: [MENU, TREE_NODE],
        padding: 16,
        keepPointer: true,
    },
    {
        id: 'explorer-copy-dialog',
        file: 'systemHierarchy/images/copy-system-dialog.png',
        url: '/systems/explorer',
        steps: async (page, h) => {
            const nodes = page.locator(TREE_NODE).filter({ visible: true })
            await h.rightClick(nodes.nth(0))
            await page.locator('[data-testid="context-copy-system"]').filter({ visible: true }).click()
            await h.rightClick(nodes.nth(1))
            await page.locator('[data-testid="context-paste-system"]').filter({ visible: true }).click()
        },
        clip: DIALOG,
    },
    {
        id: 'explorer-persons-top',
        file: 'systemHierarchy/images/persons-tab.png',
        url: t => explorer(requireTarget(t, 'keySystem'), 'persons'),
    },
    {
        id: 'explorer-history',
        file: 'systemHierarchy/images/history-tab.png',
        url: t => explorer(requireTarget(t, 'withHistory'), 'history'),
    },
    {
        id: 'explorer-history-filter',
        file: 'systemHierarchy/images/history-filter.png',
        url: t => explorer(requireTarget(t, 'withHistory'), 'history'),
        clip: '[role="radiogroup"]',
        padding: 24,
    },
    {
        id: 'explorer-spare-parts',
        file: 'systemHierarchy/images/spare-parts-tab.png',
        url: t => explorer(requireTarget(t, 'withSpares'), 'spare-parts'),
    },
    {
        id: 'explorer-spare-for',
        file: 'systemHierarchy/images/spare-for-tab.png',
        url: t => explorer(requireTarget(t, 'spareFor'), 'spare-for'),
    },
    {
        id: 'explorer-physical-item',
        file: 'systemHierarchy/images/physical-item-tab.png',
        url: t => explorer(requireTarget(t, 'withItem'), 'physical-item'),
    },
    {
        id: 'explorer-actions-menu',
        file: 'systemHierarchy/images/actions-menu.png',
        url: t => explorer(requireTarget(t, 'withItem'), 'detail'),
        steps: async page => {
            await page.locator(`${DETAIL_HEADER} button[aria-haspopup="menu"]`).last().click()
        },
        clip: [MENU, DETAIL_HEADER],
    },
    {
        id: 'explorer-move-item',
        file: 'systemHierarchy/images/move-item-dialog.png',
        url: t => explorer(requireTarget(t, 'withItem'), 'detail'),
        steps: async (page, h) => {
            await page.locator(`${DETAIL_HEADER} button[aria-haspopup="menu"]`).last().click()
            await page.getByRole('menuitem', { name: 'Move Item' }).click()
            await h.settle()
        },
        clip: DIALOG,
    },
]

// --- Systems Moving / Multi-Move / Relations ----------------------------------------------

const moving = [
    {
        // Distinct from the landing image: a branch expanded in each table.
        id: 'moving-page',
        file: 'systemsMoving/images/moving-tables.png',
        url: '/systems/moving',
        steps: async (page, h) => {
            for (const index of [0, 1]) {
                await page.locator('table').nth(index).locator('tbody tr').nth(index).locator('div.cursor-pointer').first().click()
                await h.settle()
            }
        },
    },
    {
        // Searches the (fake) name of a deeper system; the router maps it back to the real one.
        id: 'moving-search-source',
        file: 'systemsMoving/images/moving-search.png',
        url: '/systems/moving',
        steps: async (page, h) => {
            const targets = await h.targets()
            await page.getByPlaceholder(/search/i).filter({ visible: true }).first().fill(h.fakeName(requireTarget(targets, 'withItemName')))
            await page.waitForTimeout(1000)
            await h.settle()
        },
    },
    {
        id: 'moving-dialog',
        file: 'systemsMoving/images/move-system-dialog.png',
        url: '/systems/moving',
        // Drags the 2nd row of the left table onto the 3rd row of the right table.
        steps: async (page, h) => {
            const left = page.locator('table').nth(0).locator('tbody tr')
            const right = page.locator('table').nth(1).locator('tbody tr')
            await left.nth(1).locator('button.cursor-grab').dragTo(right.nth(2))
            await page.locator(DIALOG).waitFor()
            await h.settle()
        },
        clip: DIALOG,
    },
    {
        id: 'moving-error-toast',
        file: 'systemsMoving/images/move-error-toast.png',
        url: '/systems/moving',
        showToasts: true,
        steps: async page => {
            const left = page.locator('table').nth(0).locator('tbody tr')
            const right = page.locator('table').nth(1).locator('tbody tr')
            await left.nth(0).locator('button.cursor-grab').dragTo(right.nth(0))
            await page.locator('[data-sonner-toast]').first().waitFor()
        },
    },
]

const multiMove = [
    {
        id: 'multi-move-selected',
        file: 'systemsMultiMove/images/multi-move-selected.png',
        url: '/systems/multi-move',
        steps: async (page, h) => {
            await tickRows(page, 0, 3)
            await tickRows(page, 1, 1)
            await h.settle()
        },
    },
    {
        id: 'multi-move-sources',
        file: 'systemsMultiMove/images/multi-move-sources.png',
        url: '/systems/multi-move',
        steps: async (page, h) => {
            const table = page.locator('table').nth(0)
            await table.locator('tbody tr').first().locator('td').nth(2).click()
            await h.settle()
            await tickRows(page, 0, 1)
        },
        clip: 'table >> nth=0',
    },
    {
        id: 'multi-move-target',
        file: 'systemsMultiMove/images/multi-move-target.png',
        url: '/systems/multi-move',
        steps: async page => {
            await tickRows(page, 0, 2)
            await tickRows(page, 1, 1)
        },
        clip: 'table >> nth=1',
    },
    {
        id: 'multi-move-disabled-button',
        file: 'systemsMultiMove/images/move-button-disabled.png',
        url: '/systems/multi-move',
        keepPointer: true,
        steps: async page => {
            await tickRows(page, 0, 1)
            await tickRows(page, 1, 1)
            await page.locator('table').nth(0).locator('tbody [role="checkbox"][data-state="checked"]').first().click()
            await page.getByRole('button', { name: 'Move Systems here' }).hover({ force: true })
            await page.waitForTimeout(600)
        },
    },
]

const relations = [
    {
        id: 'relations-selected',
        file: 'systemsRelations/images/relations-selected.png',
        url: '/systems/relations',
        steps: async page => {
            await tickRows(page, 0, 2)
            await tickRows(page, 1, 1)
        },
    },
    {
        id: 'relations-sources',
        file: 'systemsRelations/images/relations-sources.png',
        url: '/systems/relations',
        steps: async (page, h) => {
            await tickRows(page, 0, 2)
        },
        clip: 'table >> nth=0',
    },
    {
        id: 'relations-targets',
        file: 'systemsRelations/images/relations-targets.png',
        url: '/systems/relations',
        steps: async page => {
            await tickRows(page, 0, 2)
            await tickRows(page, 1, 1)
        },
        clip: 'table >> nth=1',
    },
]

// Re-captures the module landing images that predate anonymisation (same file names).
const landingPages = [
    {
        id: 'landing-explorer',
        file: 'systemHierarchy/images/hierarchy-tree.png',
        url: t => `/systems/explorer?parent=${requireTarget(t, 'withItemParent')}`,
    },
    {
        id: 'landing-tree-expanded',
        file: 'systemHierarchy/images/tree-expanded.png',
        url: '/systems/explorer',
        // Expands the first top-level node and its first child.
        steps: async (page, h) => {
            for (const index of [0, 1]) {
                await page.locator('[data-testid="system-hierarchy-tree-panel"]').getByRole('button', { name: 'Expand' }).nth(index).click()
                await h.settle()
            }
        },
        clip: '[data-testid="system-hierarchy-tree-panel"]',
    },
    { id: 'landing-overview', file: 'systems/images/systems-overview.png', url: '/systems/overview' },
    { id: 'landing-moving', file: 'systemsMoving/images/moving-page.png', url: '/systems/moving' },
    {
        id: 'landing-multi-move',
        file: 'systemsMultiMove/images/multi-move-page.png',
        url: '/systems/multi-move',
    },
    {
        id: 'landing-relations',
        file: 'systemsRelations/images/relations-page.png',
        url: '/systems/relations',
    },
    {
        id: 'landing-type-edit',
        file: 'systemTypeEdit/images/type-edit-page.png',
        url: '/system/type-edit',
        steps: async (page, h) => selectFirstTypeGroup(page, h),
    },
]

export const SHOTS = [
    ...landingPages,
    ...systemTypeEdit,
    ...overview,
    ...systemHierarchy,
    ...moving,
    ...multiMove,
    ...relations,
]

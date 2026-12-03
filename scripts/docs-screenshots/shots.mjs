// Declarative list of user-guide screenshots, consumed by capture.mjs.
//
// Each shot:
//   id           unique id, used with --only
//   file         output path relative to docs/user-guide/ (e.g. 'systems/images/x.png')
//   url          app path to open (relative to --base-url)
//   steps        optional async (page, h) => {}; h = { settle, byTestId, rightClick, goto }
//   clip         optional selector (or list of selectors, unioned) to crop to; default viewport
//   padding      optional px around the clip (default 12)
//   keepPointer  optional; keep the mouse where steps left it (for hover tooltips)
//
// Shots use real dev data. Steps pick the first suitable row instead of hard-coded names,
// so they keep working as data changes; anything data-dependent is noted next to the shot.

const MENU = '[role="menu"]'
const DIALOG = '[role="dialog"]'

// --- System Type Edit -------------------------------------------------------------------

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
            await page.locator(`${DIALOG} input[name="name"]`).fill('Diagnostics')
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
            await page.locator(`${DIALOG} input[name="name"]`).fill('Ion Gauge')
            await page.locator(`${DIALOG} input[name="code"]`).fill('IG')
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
            await page.getByRole('button', { name: 'System type actions' }).first().click()
            await page.getByRole('menuitem', { name: 'Edit Type' }).click()
            await h.settle()
        },
        clip: DIALOG,
    },
]

export const SHOTS = [...systemTypeEdit]

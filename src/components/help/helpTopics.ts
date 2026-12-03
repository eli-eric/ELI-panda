/**
 * The single source of truth for "which user-manual page explains this screen".
 * Keys are app contexts, values are `/help/...` routes generated from
 * `docs/user-guide/` (see `src/pages/help/[[...slug]].tsx`). A unit test checks
 * every value still exists as a doc, so renaming a doc fails CI.
 */
export const HELP_TOPICS = {
    orders: '/help/orders',
    catalogue: '/help/catalogue',
    systemsExplorer: '/help/systemHierarchy',
    systemsOverview: '/help/systems',
    systemsMoving: '/help/systemsMoving',
    systemsMultiMove: '/help/systemsMultiMove',
    systemsRelations: '/help/systemsRelations',
    systemTypeEdit: '/help/systemTypeEdit',
    editSystem: '/help/systemHierarchy/workflows/editing-system-details',
} as const satisfies Record<string, `/help${string}`>

export type HelpTopic = keyof typeof HELP_TOPICS

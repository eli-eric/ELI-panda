export const RECENT_VISIT_TYPES = {
    SYSTEM: 'system',
    ORDER: 'order',
    CATALOGUE_ITEM: 'catalogueItem',
} as const

export type RecentVisitType = (typeof RECENT_VISIT_TYPES)[keyof typeof RECENT_VISIT_TYPES]

/** Max entries kept per type in storage (the dashboard shows fewer). */
export const RECENT_VISITS_CAP = 10

export interface RecentVisit {
    uid: string
    name: string
    code?: string
    visitedAt: number
}

/** What a detail view knows about the entity it shows. */
export type RecentVisitEntity = Omit<RecentVisit, 'visitedAt'>

export type RecentVisits = Record<RecentVisitType, RecentVisit[]>

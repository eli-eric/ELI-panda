import type { RecentVisitEntity } from '../types'
import { RECENT_VISIT_TYPES } from '../types'
import { useRecordVisit } from './useRecordVisit'

type Loaded<T> = T | null | undefined

interface VisitedSystem {
    uid: string
    name: string
    systemCode?: string | null
}

interface VisitedOrder {
    uid: string
    name: string
    orderNumber?: string | null
}

interface VisitedCatalogueItem {
    uid: string
    name: string
    catalogueNumber?: string | null
}

const toEntity = (uid: string, name: string, code?: string | null): RecentVisitEntity => ({
    uid,
    name,
    ...(code ? { code } : {}),
})

/** `isLoaded` false for a navigation seed (placeholder) — only real detail is recorded. */
export const useRecordSystemVisit = (system: Loaded<VisitedSystem>, isLoaded: boolean) =>
    useRecordVisit(
        RECENT_VISIT_TYPES.SYSTEM,
        system && isLoaded ? toEntity(system.uid, system.name, system.systemCode) : null,
    )

export const useRecordOrderVisit = (order: Loaded<VisitedOrder>) =>
    useRecordVisit(
        RECENT_VISIT_TYPES.ORDER,
        order ? toEntity(order.uid, order.name, order.orderNumber) : null,
    )

export const useRecordCatalogueItemVisit = (item: Loaded<VisitedCatalogueItem>) =>
    useRecordVisit(
        RECENT_VISIT_TYPES.CATALOGUE_ITEM,
        item ? toEntity(item.uid, item.name, item.catalogueNumber) : null,
    )

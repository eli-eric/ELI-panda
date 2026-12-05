import type { QueryFunction } from '@tanstack/react-query'

import type { QueryFetcherKey } from '@/utils/fetcher'
import { queryFetcher, queryMutate } from '@/utils/fetcher'

import type {
    DefaultSystems,
    DefaultSystemsUpdate,
    PhysicalItemsPage,
    PhysicalItemsQuery,
    PlacementPlan,
    PlacementRequest,
} from './placement.types'

export const DEFAULT_SYSTEMS_QUERY_KEY = 'facilityDefaultSystems'
export const PHYSICAL_ITEMS_QUERY_KEY = 'physicalItems'

// Built lazily inside the query fn so importing this module never runs `queryFetcher`.
export const defaultSystemsQueryFn: QueryFunction<DefaultSystems, QueryFetcherKey> = ctx =>
    queryFetcher<DefaultSystems>('facilityDefaultSystems')(ctx)

export const saveDefaultSystems = async (body: DefaultSystemsUpdate): Promise<DefaultSystems> => {
    const response = await queryMutate<DefaultSystems, DefaultSystemsUpdate>(
        'facilityDefaultSystems',
        'put',
    )(body)
    return response.data
}

export const toPhysicalItemsQuery = ({
    search,
    spareFor,
    container,
    includeUndelivered,
    page,
    pageSize,
}: PhysicalItemsQuery): Record<string, string | number | boolean | null> => ({
    search: search?.trim() || null,
    spareFor: spareFor ?? null,
    container: container ?? null,
    includeUndelivered: includeUndelivered ? true : null,
    page,
    pageSize,
})

export const physicalItemsQueryFn: QueryFunction<PhysicalItemsPage, QueryFetcherKey> = ctx =>
    queryFetcher<PhysicalItemsPage>('physicalItems')(ctx)

/** POST /physical-item/{itemUid}/placement — `dryRun` returns the plan without writing. */
export const postPlacement = async (
    itemUid: string,
    body: PlacementRequest,
    dryRun: boolean,
): Promise<PlacementPlan> => {
    const response = await queryMutate<PlacementPlan, PlacementRequest>(
        'physicalItemPlacement',
        'post',
        { uid: itemUid, query: dryRun ? { dryRun: true } : null },
    )(body)
    return normalizePlan(response.data, dryRun)
}

const asArray = <T>(value: T[] | null | undefined): T[] => (Array.isArray(value) ? value : [])

/** Missing arrays in the response are treated as empty — the review never crashes on them. */
export const normalizePlan = (
    raw: Partial<PlacementPlan> | null | undefined,
    dryRun: boolean,
): PlacementPlan => ({
    dryRun: raw?.dryRun ?? dryRun,
    operationId: raw?.operationId ?? null,
    moves: asArray(raw?.moves),
    createdSystems: asArray(raw?.createdSystems),
    deletedSystems: asArray(raw?.deletedSystems),
    releasedSpareLinks: asArray(raw?.releasedSpareLinks),
    itemChanges: asArray(raw?.itemChanges),
    touchedSystems: asArray(raw?.touchedSystems),
    outsideResponsibility: asArray(raw?.outsideResponsibility),
})

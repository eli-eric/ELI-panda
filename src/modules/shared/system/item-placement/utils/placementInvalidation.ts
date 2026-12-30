import type { QueryClient } from '@tanstack/react-query'

import { getSystemDetailQueryKey } from '@/modules/shared/system/system-detail/hooks/queries/useSystemDetail'
import {
    HIERARCHY_QUERY_KEY,
    LEAVES_COUNT_QUERY_KEY,
    LEAVES_QUERY_KEY,
    PHYSICAL_ITEM_ORDERS_QUERY_KEY,
    PHYSICAL_ITEM_PROPERTIES_QUERY_KEY,
    RELATIONSHIP_GRAPH_QUERY_KEY,
    SYSTEM_HISTORY_QUERY_KEY,
    SYSTEM_SPARE_PARTS_QUERY_KEY,
    SYSTEM_SUBSYSTEMS_QUERY_KEY,
    SYSTEMS_TABLE_QUERY_KEY,
} from '@/utils/query/queryKeys'
import { matchesSpareAffectedQuery } from '@/utils/query/spareInvalidationPredicate'

import type { PlacementPlan } from '../api/placement.types'
import { PHYSICAL_ITEMS_QUERY_KEY } from '../api/placementApi'
import { SYSTEM_TARGET_SEARCH_QUERY_KEY } from '../hooks/useSystemTargetSearch'

// Placement changes the item of several systems and possibly the structure (new / deleted
// systems), spare coverage and the item search — everything below may render stale data.
const STRUCTURE_KEYS = [
    HIERARCHY_QUERY_KEY,
    LEAVES_QUERY_KEY,
    LEAVES_COUNT_QUERY_KEY,
    RELATIONSHIP_GRAPH_QUERY_KEY,
    SYSTEMS_TABLE_QUERY_KEY,
    SYSTEM_SPARE_PARTS_QUERY_KEY,
    SYSTEM_SUBSYSTEMS_QUERY_KEY,
    PHYSICAL_ITEMS_QUERY_KEY,
    SYSTEM_TARGET_SEARCH_QUERY_KEY,
    PHYSICAL_ITEM_PROPERTIES_QUERY_KEY,
    PHYSICAL_ITEM_ORDERS_QUERY_KEY,
] as const

export const getAffectedSystemUids = (
    plan: PlacementPlan,
    knownUids: ReadonlyArray<string> = [],
): string[] =>
    Array.from(
        new Set(
            [
                ...plan.touchedSystems.map(system => system.uid),
                ...plan.moves.flatMap(move => [move.from?.uid, move.to.uid]),
                ...plan.createdSystems.flatMap(created => [created.system.uid, created.parent.uid]),
                ...plan.deletedSystems.map(deleted => deleted.system.uid),
                ...plan.releasedSpareLinks.flatMap(link => [
                    link.spareSystem.uid,
                    link.coveredSystem.uid,
                ]),
                ...knownUids,
            ].filter((uid): uid is string => !!uid),
        ),
    )

/** After a successful placement: tree, leaves (+count), detail + history of every touched system, spares. */
export const invalidateAfterPlacement = async (
    queryClient: QueryClient,
    plan: PlacementPlan,
    knownUids: ReadonlyArray<string> = [],
) => {
    const uids = getAffectedSystemUids(plan, knownUids)
    await Promise.all([
        ...STRUCTURE_KEYS.map(key => queryClient.invalidateQueries({ queryKey: [key] })),
        ...uids.flatMap(uid => [
            queryClient.invalidateQueries({ queryKey: getSystemDetailQueryKey(uid) }),
            queryClient.invalidateQueries({ queryKey: [SYSTEM_HISTORY_QUERY_KEY, { uid }] }),
        ]),
        // legacy keys (GraphQL detail, overlays) that carry one of the uids in their params
        queryClient.invalidateQueries({ predicate: matchesSpareAffectedQuery(uids) }),
    ])
}

/**
 * 409: details and search results shown around the dialog are outdated — invalidate them so
 * the open views refetch. (Tokens themselves are always re-read from the server.)
 */
export const invalidateStaleSystems = (queryClient: QueryClient, uids: ReadonlyArray<string>) =>
    Promise.all([
        ...uids.map(uid =>
            queryClient.invalidateQueries({ queryKey: getSystemDetailQueryKey(uid) }),
        ),
        queryClient.invalidateQueries({ queryKey: [PHYSICAL_ITEMS_QUERY_KEY] }),
        queryClient.invalidateQueries({ queryKey: [SYSTEM_TARGET_SEARCH_QUERY_KEY] }),
    ])

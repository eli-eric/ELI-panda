import { type QueryFunctionContext, useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'

import type { SystemDetail, SystemsResponse } from '@/types/responses/systems'
import type { QueryFetcherKey } from '@/utils/fetcher'
import { queryFetcher } from '@/utils/fetcher'

import {
    collectLoadedSubtreeUids,
    type LoadedSubtree,
    mergeLoadedSubtrees,
    resolveSubtrees,
} from '../utils/loadedSubtrees'

const fetchSystemsList = queryFetcher<SystemsResponse>('systemsList')
const fetchSubsystems = queryFetcher<SystemDetail[]>('systemSubsystems')

const isFulfilled = <T>(result: PromiseSettledResult<T>): result is PromiseFulfilledResult<T> =>
    result.status === 'fulfilled'

/**
 * Overview "Refresh": refetches the systems list plus every subtree the user has
 * expanded (those are lazily loaded and merged into the list cache), then writes
 * the result in one go so expanded rows keep their (fresh) children.
 * A subtree whose refetch fails keeps its cached children; rows expanded during the
 * refresh keep theirs too. Errors surface via `useSystems` (query error toast); the old data stays.
 */
export const useRefreshSystems = (queryKey: QueryFetcherKey) => {
    const queryClient = useQueryClient()
    const [isRefreshing, setIsRefreshing] = useState(false)

    const fetchSubtree = useCallback(
        async (uid: string): Promise<LoadedSubtree> => ({
            uid,
            subsystems: await queryClient.fetchQuery({
                queryKey: ['subsystems', { uid }] as QueryFetcherKey,
                queryFn: fetchSubsystems,
                staleTime: 0,
            }),
        }),
        [queryClient],
    )

    const refresh = useCallback(async (): Promise<void> => {
        const previous = queryClient.getQueryData<SystemsResponse>(queryKey)
        const expandedUids = collectLoadedSubtreeUids(previous?.data)

        const fetchAll = async (ctx: QueryFunctionContext<QueryFetcherKey>) => {
            const [list, ...subtrees] = await Promise.allSettled([
                fetchSystemsList(ctx),
                ...expandedUids.map(fetchSubtree),
            ])
            if (list.status === 'rejected') throw list.reason
            const loaded = (subtrees as PromiseSettledResult<LoadedSubtree>[]).filter(isFulfilled)
            const value = list.value as SystemsResponse
            // re-read: rows may have been expanded while we were fetching
            const current = queryClient.getQueryData<SystemsResponse>(queryKey)?.data
            const subtreesToApply = resolveSubtrees(
                current,
                expandedUids,
                loaded.map(r => r.value),
            )
            return { ...value, data: mergeLoadedSubtrees(value.data, subtreesToApply) }
        }

        setIsRefreshing(true)
        try {
            await queryClient.fetchQuery({ queryKey, queryFn: fetchAll, staleTime: 0 })
        } catch {
            // query error state is surfaced by useSystems
        } finally {
            setIsRefreshing(false)
        }
    }, [queryClient, queryKey, fetchSubtree])

    return { refresh, isRefreshing }
}

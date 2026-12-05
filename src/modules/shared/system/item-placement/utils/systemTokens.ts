import type { QueryClient, QueryFunction } from '@tanstack/react-query'

import { getSystemDetailQueryKey } from '@/modules/shared/system/system-detail/hooks/queries/useSystemDetail'
import type { SystemDetail } from '@/modules/shared/system/system-detail/types'
import type { AxiosError } from '@/types/http'
import type { QueryFetcherKey } from '@/utils/fetcher'
import { queryFetcher } from '@/utils/fetcher'

import type { SystemTokens } from './buildPlacementRequest'

const detailQueryFn: QueryFunction<SystemDetail, QueryFetcherKey> = ctx =>
    queryFetcher<SystemDetail>('systemDetail')(ctx)

// always from the server (staleTime 0): a cached detail may carry an outdated token, which
// would turn the preview into a 409. The fetch also refreshes the detail cache.
const loadDetail = (queryClient: QueryClient, uid: string) =>
    queryClient.fetchQuery<SystemDetail, AxiosError, SystemDetail, QueryFetcherKey>({
        queryKey: getSystemDetailQueryKey(uid),
        queryFn: detailQueryFn,
        staleTime: 0,
    })

/** Current concurrency tokens (`lastUpdateTime`) of the touched systems. */
export const loadSystemTokens = async (
    queryClient: QueryClient,
    uids: ReadonlyArray<string>,
): Promise<SystemTokens> => {
    const details = await Promise.all(uids.map(uid => loadDetail(queryClient, uid)))
    return Object.fromEntries(details.map((detail, i) => [uids[i], detail?.lastUpdateTime ?? null]))
}

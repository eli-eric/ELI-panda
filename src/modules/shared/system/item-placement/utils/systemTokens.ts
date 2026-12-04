import type { QueryClient, QueryFunction } from '@tanstack/react-query'

import { getSystemDetailQueryKey } from '@/modules/shared/system/system-detail/hooks/queries/useSystemDetail'
import type { SystemDetail } from '@/modules/shared/system/system-detail/types'
import type { AxiosError } from '@/types/http'
import type { QueryFetcherKey } from '@/utils/fetcher'
import { queryFetcher } from '@/utils/fetcher'

import type { SystemTokens } from './buildPlacementRequest'

const detailQueryFn: QueryFunction<SystemDetail, QueryFetcherKey> = ctx =>
    queryFetcher<SystemDetail>('systemDetail')(ctx)

const loadDetail = (queryClient: QueryClient, uid: string, fresh: boolean) => {
    const options = { queryKey: getSystemDetailQueryKey(uid), queryFn: detailQueryFn }
    return fresh
        ? queryClient.fetchQuery<SystemDetail, AxiosError, SystemDetail, QueryFetcherKey>({
              ...options,
              staleTime: 0,
          })
        : queryClient.ensureQueryData<SystemDetail, AxiosError, SystemDetail, QueryFetcherKey>(
              options,
          )
}

/**
 * Concurrency tokens of the touched systems, read from the system-detail cache (the
 * detail the user looks at). `fresh` refetches them — after a 409 the cache is stale.
 */
export const loadSystemTokens = async (
    queryClient: QueryClient,
    uids: ReadonlyArray<string>,
    fresh = false,
): Promise<SystemTokens> => {
    const details = await Promise.all(uids.map(uid => loadDetail(queryClient, uid, fresh)))
    return Object.fromEntries(details.map((detail, i) => [uids[i], detail?.lastUpdateTime ?? null]))
}

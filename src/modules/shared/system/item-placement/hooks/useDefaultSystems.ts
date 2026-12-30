import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import type { AxiosError } from '@/types/http'
import type { QueryFetcherKey } from '@/utils/fetcher'
import { HIERARCHY_QUERY_KEY, SYSTEM_DETAIL_QUERY_KEY } from '@/utils/query/queryKeys'

import type { DefaultSystems, DefaultSystemsUpdate } from '../api/placement.types'
import {
    DEFAULT_SYSTEMS_QUERY_KEY,
    defaultSystemsQueryFn,
    saveDefaultSystems,
} from '../api/placementApi'

/** GET /facility/default-systems — the facility's Stock and Trash containers. */
export const useDefaultSystems = (enabled = true) =>
    useQuery<DefaultSystems, AxiosError, DefaultSystems, QueryFetcherKey>({
        queryKey: [DEFAULT_SYSTEMS_QUERY_KEY],
        queryFn: defaultSystemsQueryFn,
        enabled,
        // admin-only configuration, changes rarely
        staleTime: 5 * 60 * 1000,
        retry: 1,
    })

/** PUT /facility/default-systems (admin). Badges in tree/detail follow the new containers. */
export const useSaveDefaultSystems = () => {
    const queryClient = useQueryClient()
    return useMutation<DefaultSystems, AxiosError, DefaultSystemsUpdate>({
        mutationKey: ['save-default-systems'],
        mutationFn: saveDefaultSystems,
        onSuccess: async saved => {
            if (saved) queryClient.setQueryData([DEFAULT_SYSTEMS_QUERY_KEY], saved)
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: [DEFAULT_SYSTEMS_QUERY_KEY] }),
                queryClient.invalidateQueries({ queryKey: [HIERARCHY_QUERY_KEY] }),
                queryClient.invalidateQueries({ queryKey: [SYSTEM_DETAIL_QUERY_KEY] }),
            ])
        },
    })
}

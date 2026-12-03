import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useState } from 'react'

import type { SystemDetail, SystemsResponse } from '@/types/responses/systems'
import type { QueryFetcherKey } from '@/utils/fetcher'
import { queryFetcher } from '@/utils/fetcher'

import { addSubsystems } from '../utils'
import { useSystems } from './useSystems'

export const useSubsystems = (tableId: string, enableQueryURL: boolean = false) => {
    const [uid, setUid] = useState<string | null>(null)
    const { queryKey } = useSystems(tableId, false, undefined, enableQueryURL)

    const queryClient = useQueryClient()

    const queryKeySubsystems: QueryFetcherKey = ['subsystems', { uid }]

    const { isLoading: pending, data: response } = useQuery({
        queryKey: queryKeySubsystems,
        queryFn: queryFetcher<SystemDetail[]>('systemSubsystems'),
        enabled: !!uid,
        staleTime: 0,
    })

    useEffect(() => {
        if (response) {
            queryClient.setQueryData<SystemsResponse>(
                queryKey,
                prev => {
                    if (prev) {
                        return {
                            ...prev,
                            data: addSubsystems(prev.data, response, uid),
                        }
                    } else {
                        return prev
                    }
                },
                { updatedAt: Date.now() },
            )
        }
        return () => {}
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [response])

    /**
     * Expanding the row already loaded last time doesn't change `uid`, so the effect
     * above wouldn't run; if a refresh dropped its children the row stays empty.
     * Re-apply the cached children right away and refetch them.
     */
    const expand = useCallback(
        (nextUid: string | null) => {
            if (nextUid && nextUid === uid) {
                const subsystemsKey: QueryFetcherKey = ['subsystems', { uid: nextUid }]
                const cached = queryClient.getQueryData<SystemDetail[]>(subsystemsKey)
                if (cached) {
                    queryClient.setQueryData<SystemsResponse>(
                        queryKey,
                        prev =>
                            prev && { ...prev, data: addSubsystems(prev.data, cached, nextUid) },
                        { updatedAt: Date.now() },
                    )
                }
                queryClient.invalidateQueries({ queryKey: subsystemsKey })
            }
            setUid(nextUid)
        },
        [uid, queryClient, queryKey],
    )

    return { setUid: expand, pending, queryKey: queryKeySubsystems }
}

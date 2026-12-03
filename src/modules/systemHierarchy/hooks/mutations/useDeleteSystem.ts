import { useMutation, useQueryClient } from '@tanstack/react-query'

import type { SystemDetail } from '@/modules/shared/system/system-detail'
import { getSystemDetailQueryKey } from '@/modules/shared/system/system-detail/hooks/queries/useSystemDetail'
import { refreshParentOfChange } from '@/modules/shared/system/system-detail/utils/refreshAfterSystemWrite'
import type { AxiosError } from '@/types/http'
import { queryMutate } from '@/utils/fetcher'

import {
    HIERARCHY_QUERY_KEY,
    LEAVES_COUNT_QUERY_KEY,
    LEAVES_QUERY_KEY,
    RELATIONSHIP_GRAPH_QUERY_KEY,
} from '../../types/constants'
import { useRecalculateSpareParts } from './useRecalculateSpareParts'

// parentUid: fallback when the deleted system's detail was never cached (e.g. a leaves row)
type DeleteSystemVariables = { uid: string; parentUid?: string | null }

export const useDeleteSystem = () => {
    const queryClient = useQueryClient()
    const recalculateSpareParts = useRecalculateSpareParts()

    // Refresh the hierarchy/leaves/graph views. Fire-and-forget on purpose —
    // TanStack handles the refetch; we never need to await it here.
    const invalidateHierarchy = () => {
        queryClient.invalidateQueries({ queryKey: [HIERARCHY_QUERY_KEY] })
        queryClient.invalidateQueries({ queryKey: [LEAVES_QUERY_KEY] })
        queryClient.invalidateQueries({ queryKey: [LEAVES_COUNT_QUERY_KEY] })
        queryClient.invalidateQueries({ queryKey: [RELATIONSHIP_GRAPH_QUERY_KEY] })
    }

    return useMutation<unknown, AxiosError, DeleteSystemVariables>({
        mutationFn: ({ uid }) => queryMutate('system', 'delete', { uid })(undefined),
        // Keep onSuccess synchronous so the delete (and its toast) resolves as soon
        // as the system is gone — without waiting on the slower recalc.
        onSuccess: (_, { uid, parentUid }) => {
            // Immediate refresh so the deleted node disappears promptly.
            invalidateHierarchy()
            refreshParentOfChange(
                queryClient,
                queryClient.getQueryData<SystemDetail>(getSystemDetailQueryKey(uid))?.parentUid ??
                    parentUid,
            )
            // Deleting a system can shift spare-parts coverage of related systems.
            // Run unconditionally: a recursive delete may remove subsystems with
            // spare relations we can't cheaply detect client-side, and a stale
            // coverage number is worse than one extra request (matches legacy delete).
            // Recompute in the background, then refresh the hierarchy views the
            // shared recalc doesn't cover. A recalc failure must not mask the
            // successful delete — the hook swallows it.
            void recalculateSpareParts().then(recalculated => {
                if (recalculated) invalidateHierarchy()
            })
        },
    })
}

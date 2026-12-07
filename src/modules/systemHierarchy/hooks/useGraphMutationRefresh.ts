import { useCallback } from 'react'

import type { SystemDetail } from '@/modules/shared/system/system-detail/types'

interface UseGraphMutationRefreshParams {
    handleExpand: (uid: string, forceRefresh?: boolean) => Promise<void>
    handleNodeDeleted: (uid: string) => Promise<void>
}

/**
 * Keeps the graph in step with hierarchy mutations made from it (the mutations already
 * invalidate `RELATIONSHIP_GRAPH_QUERY_KEY`, i.e. the root graph refetches).
 */
export const useGraphMutationRefresh = ({
    handleExpand,
    handleNodeDeleted,
}: UseGraphMutationRefreshParams) => {
    // Created from a node's menu, so it always has that node as parent: re-fetching the
    // parent's neighbourhood (as after paste) brings the new child in.
    const handleSystemCreated = useCallback(
        (created: SystemDetail) => {
            if (created.parentUid) void handleExpand(created.parentUid, true)
        },
        [handleExpand],
    )

    const handleSystemDeleted = useCallback(
        (uid: string) => void handleNodeDeleted(uid),
        [handleNodeDeleted],
    )

    return { handleSystemCreated, handleSystemDeleted }
}

import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'

import { runSystemScopedWrite } from '@/modules/shared/system/system-detail/hooks/mutations/useSystemScopedWrite'
import type { SystemDetail, SystemPatchFields } from '@/modules/shared/system/system-detail/types'

/**
 * PATCH /system/:uid `{ isTreeNode }` for any system (context-menu actions). Goes through
 * the same scoped write as the inline detail saves: queued per system, carries the cached
 * concurrency token, writes the fresh detail back and refreshes the tree + leaves counts.
 */
export const useSetTreeNodeFlag = () => {
    const queryClient = useQueryClient()
    const [pendingCount, setPendingCount] = useState(0)

    const setTreeNodeFlag = useCallback(
        async (uid: string, isTreeNode: boolean): Promise<SystemDetail> => {
            setPendingCount(count => count + 1)
            try {
                return await runSystemScopedWrite<SystemPatchFields>(
                    queryClient,
                    uid,
                    'systemDetail',
                    'patch',
                    { body: { isTreeNode }, changedFields: ['isTreeNode'] },
                )
            } finally {
                setPendingCount(count => count - 1)
            }
        },
        [queryClient],
    )

    return { setTreeNodeFlag, isPending: pendingCount > 0 }
}

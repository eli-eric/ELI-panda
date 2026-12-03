import { useMutation, useQueryClient } from '@tanstack/react-query'

import type { SystemDetail, SystemPatchFields } from '@/modules/shared/system/system-detail/types'
import { refreshAfterSystemWrite } from '@/modules/shared/system/system-detail/utils/refreshAfterSystemWrite'
import type { AxiosError } from '@/types/http'
import { queryMutate } from '@/utils/fetcher'

type SetTreeNodeFlagVariables = { uid: string; isTreeNode: boolean }

/**
 * PATCH /system/:uid `{ isTreeNode }` for any system (context-menu actions). No
 * concurrency token: a single-flag write can't clobber another field's edit.
 */
export const useSetTreeNodeFlag = () => {
    const queryClient = useQueryClient()

    return useMutation<SystemDetail, AxiosError, SetTreeNodeFlagVariables>({
        mutationFn: async ({ uid, isTreeNode }) => {
            const response = await queryMutate<SystemDetail, SystemPatchFields>(
                'systemDetail',
                'patch',
                { uid },
            )({ isTreeNode })
            return response.data
        },
        onSuccess: detail => refreshAfterSystemWrite(queryClient, detail, ['isTreeNode']),
    })
}

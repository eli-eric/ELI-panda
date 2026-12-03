import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { useIntl } from 'react-intl'
import { toast } from 'sonner'

import { usePermission } from '@/hooks/usePermission'
import { message } from '@/i18n/src/messages'
import { confirmSystemEdit } from '@/modules/shared/system/edit-permission'
import { ROLE } from '@/types/constants/roles'
import { isBadRequestError } from '@/types/http'
import { createMessageValues } from '@/utils/formatters'

import { useSetTreeNodeFlag } from './mutations/useSetTreeNodeFlag'

const messages = message.systemHierarchy.treeNode

/** Explorer context-menu actions that flip a system between folder and leaf. */
export const useTreeNodeFlagAction = () => {
    const { formatMessage: fm } = useIntl()
    const queryClient = useQueryClient()
    const canEdit = usePermission([ROLE.SYSTEM_EDIT])
    const { mutateAsync, isPending } = useSetTreeNodeFlag()

    const setTreeNodeFlag = useCallback(
        async (uid: string, name: string, isTreeNode: boolean) => {
            if (!canEdit || isPending) return
            if (!(await confirmSystemEdit(queryClient, uid, fm))) return

            const values = createMessageValues({ name })
            toast.promise(mutateAsync({ uid, isTreeNode }), {
                loading: fm({ id: messages.converting }),
                success: () =>
                    fm(
                        { id: isTreeNode ? messages.convertedToFolder : messages.convertedToLeaf },
                        values,
                    ),
                // 400 = the API refused to unflag a folder that still has subsystems
                error: (error: unknown) =>
                    fm(
                        { id: isBadRequestError(error) ? messages.hasSubsystems : messages.error },
                        values,
                    ),
            })
        },
        [canEdit, isPending, queryClient, fm, mutateAsync],
    )

    const handleConvertToFolder = useCallback(
        (uid: string, name: string) => setTreeNodeFlag(uid, name, true),
        [setTreeNodeFlag],
    )
    const handleConvertToLeaf = useCallback(
        (uid: string, name: string) => setTreeNodeFlag(uid, name, false),
        [setTreeNodeFlag],
    )

    return { canEdit, handleConvertToFolder, handleConvertToLeaf, isPending }
}

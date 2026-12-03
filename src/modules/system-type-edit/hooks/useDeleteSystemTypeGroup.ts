import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { useIntl } from 'react-intl'
import { toast } from 'sonner'

import { message } from '@/i18n/src/messages'
import type { AxiosError } from '@/types/http'
import { queryMutate } from '@/utils/fetcher'

import { SYSTEM_TYPE_GROUPS_QUERY_KEY } from '../constants'

const messages = message.common.systemTypeEdit

interface DeleteConflictBody {
    errorMessage?: string
    relatedNodes?: { label: string; count: number }[]
}

interface GroupRef {
    uid: string
    name: string
}

interface Options {
    onDeleted?: (uid: string) => void
}

const isConflict = (error: AxiosError | undefined): boolean => error?.response?.status === 409

/** "Label (count), Label (count)"; '' when the 409 body lacks `relatedNodes`. */
export const formatRelatedNodes = (body: DeleteConflictBody | undefined): string => {
    const nodes = body?.relatedNodes
    if (!Array.isArray(nodes)) return ''
    return nodes.map(node => `${node.label} (${node.count})`).join(', ')
}

/**
 * Deletes a system type group (`DELETE /system/system-type-group/:uid`) with toast feedback.
 * The API answers 409 + related nodes when the group still has system types.
 */
export const useDeleteSystemTypeGroup = ({ onDeleted }: Options = {}) => {
    const { formatMessage: fm } = useIntl()
    const queryClient = useQueryClient()

    const getErrorMessage = useCallback(
        (name: string, error: AxiosError<DeleteConflictBody>) => {
            if (!isConflict(error)) return fm({ id: messages.deleteGroupFailed }, { name })
            const body = error.response?.data
            const items = formatRelatedNodes(body)
            if (items) return fm({ id: messages.deleteGroupConflict }, { name, items })
            return body?.errorMessage || fm({ id: messages.deleteGroupFailed }, { name })
        },
        [fm],
    )

    const deleteGroup = useCallback(
        ({ uid, name }: GroupRef): Promise<void> => {
            const promise = queryMutate<string, void>('systemTypeGroup', 'delete', {
                uid,
                responseType: 'text',
            })(undefined)

            toast.promise(promise, {
                loading: fm({ id: messages.deletingGroup }),
                success: () => {
                    queryClient.invalidateQueries({ queryKey: [SYSTEM_TYPE_GROUPS_QUERY_KEY] })
                    onDeleted?.(uid)
                    return fm({ id: messages.groupDeleted }, { name })
                },
                error: (error: AxiosError<DeleteConflictBody>) => getErrorMessage(name, error),
            })

            return promise.then(
                () => undefined,
                () => undefined,
            )
        },
        [fm, queryClient, onDeleted, getErrorMessage],
    )

    return { deleteGroup }
}

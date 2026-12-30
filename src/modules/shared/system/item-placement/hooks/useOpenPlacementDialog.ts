import { useCallback } from 'react'
import { useIntl } from 'react-intl'

import { message } from '@/i18n/src/messages'
import { useDynamicModalStore } from '@/store/useDynamicModalStore'

import type { PlacementPlan } from '../api/placement.types'
import type { PlacementDialogProps } from '../components/PlacementDialog.cont'
import { PlacementDialogContainer } from '../components/PlacementDialog.cont'

export const PLACEMENT_DIALOG_ID = 'item-placement-dialog'

export type OpenPlacementDialogParams = Omit<PlacementDialogProps, 'onClose'>

/** Opens the PlacementDialog (one at a time); it closes itself after a successful confirm. */
export const useOpenPlacementDialog = () => {
    const { formatMessage: fm } = useIntl()
    const { openModal, closeModal } = useDynamicModalStore()

    return useCallback(
        ({ onSuccess, ...params }: OpenPlacementDialogParams) =>
            openModal('dialog', {
                id: PLACEMENT_DIALOG_ID,
                component: PlacementDialogContainer,
                props: {
                    ...params,
                    title: fm({ id: message.itemPlacement.title[params.mode] }),
                    size: 'xl',
                    onSuccess: (plan: PlacementPlan) => {
                        closeModal(PLACEMENT_DIALOG_ID)
                        onSuccess?.(plan)
                    },
                },
            }),
        [fm, openModal, closeModal],
    )
}

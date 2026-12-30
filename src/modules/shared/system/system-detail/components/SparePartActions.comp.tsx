import { useQueryClient } from '@tanstack/react-query'
import type { FC } from 'react'
import { useIntl } from 'react-intl'

import { Tooltip } from '@/components/Tooltip'
import { Button } from '@/components/ui/button'
import { isFeatureEnabled } from '@/config/featureFlags'
import { message } from '@/i18n/src/messages'
import { useOpenPlacementDialog } from '@/modules/shared/system/item-placement/hooks/useOpenPlacementDialog'
import { isItemPlacementEnabled } from '@/modules/shared/system/item-placement/utils/featureFlag'
import { spareToItemRow } from '@/modules/shared/system/item-placement/utils/spareToItemRow'
import { SpareRelationshipDeleteButton } from '@/modules/shared/system/use-spare/components/spare-relationship-delete-button.comp'
import { useSpareDialog } from '@/modules/shared/system/use-spare/useSpareDialog'

import { getCachedSystemDetail } from '../hooks/queries/useSystemDetail'
import type { SpareSystemRef } from '../types'

interface Props {
    node: SpareSystemRef
    currentSystemUid: string
    canEdit: boolean
}

const messages = message.common.spareAssignment

// Returns the tooltip id for the Use button. `null` second slot means the button
// is enabled (last branch = enabled-state tooltip).
const pickUseTooltipId = (
    canEdit: boolean,
    featureEnabled: boolean,
    physicalItemUid: string | null,
): string => {
    if (!canEdit) return messages.noPermissionTooltip
    if (!featureEnabled) return messages.useSpareDisabledTooltip
    if (!physicalItemUid) return messages.noPhysicalItemTooltip
    return messages.useSpareTooltip
}

export const SparePartActions: FC<Props> = ({ node, currentSystemUid, canEdit }) => {
    const { formatMessage: fm } = useIntl()
    const queryClient = useQueryClient()
    const openUseSpare = useSpareDialog()
    const openPlacement = useOpenPlacementDialog()
    const physicalItemUid = node.physicalItem?.uid ?? null
    // the new placement flow enables "Use" (→ Replace) everywhere, prod included
    const placementV2 = isItemPlacementEnabled()
    const featureEnabled = placementV2 || isFeatureEnabled('enableSparePartsAssignment')

    const useDisabled = !canEdit || !featureEnabled || !physicalItemUid
    const useTooltipId = pickUseTooltipId(canEdit, featureEnabled, physicalItemUid)

    const handleUseSpare = () => {
        if (useDisabled || !physicalItemUid) return
        if (placementV2) {
            const hasItem = !!getCachedSystemDetail(queryClient, currentSystemUid)?.physicalItem
            openPlacement({
                mode: hasItem ? 'replace' : 'add',
                systemUid: currentSystemUid,
                preselectedItem: spareToItemRow(node),
            })
            return
        }
        openUseSpare({
            systemUid: currentSystemUid,
            spareItemUid: physicalItemUid,
            spareSystemUid: node.uid,
        })
    }

    return (
        <div className="flex items-center gap-1 shrink-0">
            <Tooltip content={fm({ id: useTooltipId })}>
                <Button
                    type="button"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    disabled={useDisabled}
                    onClick={handleUseSpare}
                    data-testid={`spare-use-${node.uid}`}
                >
                    {fm({ id: messages.useSpare })}
                </Button>
            </Tooltip>
            <SpareRelationshipDeleteButton
                currentSystemUid={currentSystemUid}
                relatedSystemUid={node.uid}
                direction="inbound"
                canEdit={canEdit}
            />
        </div>
    )
}

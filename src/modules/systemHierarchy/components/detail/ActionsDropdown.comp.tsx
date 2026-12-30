import {
    ArrowLeftRight,
    MoreVertical,
    Move,
    Package,
    PackagePlus,
    Plus,
    SlidersHorizontal,
    Wrench,
} from 'lucide-react'
import type { FC } from 'react'
import { useIntl } from 'react-intl'

import { Button } from '@/components/ui/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { usePermission } from '@/hooks/usePermission'
import { message } from '@/i18n/src/messages'
import { openItemAssignModal } from '@/modules/shared/form/itemAssign/item-assign.modal'
import { openItemMoveModal } from '@/modules/shared/form/itemMoving/item-move.modal'
import { useAssignSparesNavigation } from '@/modules/shared/hooks/useAssignSparesNavigation'
import type { PlacementMode, PlacementPlan } from '@/modules/shared/system/item-placement'
import { useOpenPlacementDialog } from '@/modules/shared/system/item-placement/hooks/useOpenPlacementDialog'
import { isItemPlacementEnabled } from '@/modules/shared/system/item-placement/utils/featureFlag'
import type { SystemDetail } from '@/modules/shared/system/system-detail'
import { ROLE } from '@/types/constants/roles'

import { useCreateSubsystemAction } from '../../hooks/useCreateSubsystemAction'
import { canCreateUnderLeaf } from '../../utils/predicates'
import { openSetMinimalSparesModal } from './set-minimal-spares.modal'

interface ActionsDropdownProps {
    system: SystemDetail
    /** the placement deleted this system (Move + "Delete" afterwards) — leave its detail */
    onSystemDeleted?: () => void
}

const deletesSystem = (plan: PlacementPlan, uid: string) =>
    plan.deletedSystems.some(deleted => deleted.system.uid === uid)

export const ActionsDropdown: FC<ActionsDropdownProps> = ({ system, onSystemDeleted }) => {
    const { formatMessage: fm } = useIntl()
    // role gate only — responsibility is a soft lock confirmed inside each write
    const canEdit = usePermission([ROLE.SYSTEM_EDIT])
    const hasPhysicalItem = !!system.physicalItem
    const canCreateSubsystem = canCreateUnderLeaf(system)
    const { handleCreateSubsystem } = useCreateSubsystemAction()
    const handleCreateClick = () => {
        if (system.systemLevel) handleCreateSubsystem(system.uid, system.name, system.systemLevel)
    }

    // new placement flow (flag): Move / Replace when the system has an item, Add when empty;
    // the soft lock is one confirm in the dialog's Review step
    const placementV2 = isItemPlacementEnabled()
    const openPlacement = useOpenPlacementDialog()
    const canAddItem = !hasPhysicalItem && !system.isContainer
    const handlePlacement = (mode: PlacementMode) =>
        openPlacement({
            mode,
            systemUid: system.uid,
            onSuccess: plan => {
                if (deletesSystem(plan, system.uid)) onSystemDeleted?.()
            },
        })

    const handleAssignSpares = useAssignSparesNavigation({
        uid: system.uid,
        parentPath: system.parentPath,
        catalogueNumber: system.physicalItem?.catalogueItem?.catalogueNumber ?? null,
    })

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <MoreVertical className="h-4 w-4 text-muted-foreground" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" data-testid={`actions-${system.uid}`}>
                {canCreateSubsystem && (
                    <DropdownMenuItem
                        className="cursor-pointer"
                        disabled={!canEdit}
                        onClick={handleCreateClick}
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        {fm({ id: message.systemHierarchy.detail.createSubsystem })}
                    </DropdownMenuItem>
                )}
                {placementV2 && hasPhysicalItem && (
                    <>
                        <DropdownMenuItem
                            className="cursor-pointer"
                            disabled={!canEdit}
                            onClick={() => handlePlacement('move')}
                            data-testid="action-move-item"
                        >
                            <Move className="h-4 w-4 mr-2" />
                            {fm({ id: message.itemPlacement.actions.move })}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            className="cursor-pointer"
                            disabled={!canEdit}
                            onClick={() => handlePlacement('replace')}
                            data-testid="action-replace-item"
                        >
                            <ArrowLeftRight className="h-4 w-4 mr-2" />
                            {fm({ id: message.itemPlacement.actions.replace })}
                        </DropdownMenuItem>
                    </>
                )}
                {placementV2 && canAddItem && (
                    <DropdownMenuItem
                        className="cursor-pointer"
                        disabled={!canEdit}
                        onClick={() => handlePlacement('add')}
                        data-testid="action-add-item"
                    >
                        <PackagePlus className="h-4 w-4 mr-2" />
                        {fm({ id: message.itemPlacement.actions.add })}
                    </DropdownMenuItem>
                )}
                {!placementV2 && hasPhysicalItem && (
                    <DropdownMenuItem
                        className="cursor-pointer"
                        disabled={!canEdit}
                        onClick={() => openItemMoveModal(system)}
                    >
                        <Move className="h-4 w-4 mr-2" />
                        {fm({ id: message.systemHierarchy.detail.moveItem })}
                    </DropdownMenuItem>
                )}
                <DropdownMenuItem
                    className="cursor-pointer"
                    disabled={!canEdit}
                    onClick={handleAssignSpares}
                >
                    <Wrench className="h-4 w-4 mr-2" />
                    {fm({ id: message.systemHierarchy.detail.assignSpares })}
                </DropdownMenuItem>
                <DropdownMenuItem
                    className="cursor-pointer"
                    disabled={!canEdit}
                    onClick={() =>
                        openSetMinimalSparesModal({
                            system,
                            title: fm({ id: message.systemHierarchy.detail.setMinimalSpares }),
                            currentValue: system.minimalSpareParstCount,
                        })
                    }
                >
                    <SlidersHorizontal className="h-4 w-4 mr-2" />
                    {fm({ id: message.systemHierarchy.detail.setMinimalSpares })}
                </DropdownMenuItem>
                {!placementV2 && !hasPhysicalItem && (
                    <DropdownMenuItem
                        className="cursor-pointer"
                        disabled={!canEdit}
                        onClick={() => openItemAssignModal(system)}
                    >
                        <Package className="h-4 w-4 mr-2" />
                        {fm({ id: message.systemHierarchy.detail.assignItem })}
                    </DropdownMenuItem>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

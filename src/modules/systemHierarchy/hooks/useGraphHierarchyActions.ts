import { useCallback } from 'react'

import { usePermission } from '@/hooks/usePermission'
import type { SystemDetail } from '@/modules/shared/system/system-detail/types'
import { ROLE } from '@/types/constants/roles'
import { isSystemLevel } from '@/types/constants/systemLevel'

import type { GraphNodeHierarchyMenu, RelationshipGraphNode } from '../types/graph'
import { canCreateUnderLeaf } from '../utils/predicates'
import { useCreateSubsystemAction } from './useCreateSubsystemAction'

interface UseGraphHierarchyActionsOptions {
    /** the graph refreshes / expands instead of navigating away */
    onCreated: (created: SystemDetail) => void
}

/** Create subsystem for graph nodes, on the same hook and level rules as the tree. */
export const useGraphHierarchyActions = ({ onCreated }: UseGraphHierarchyActionsOptions) => {
    const { handleCreateSubsystem } = useCreateSubsystemAction({ onCreated })
    const canEdit = !!usePermission([ROLE.SYSTEM_EDIT])

    const getHierarchyMenu = useCallback(
        (node: RelationshipGraphNode): GraphNodeHierarchyMenu => ({
            canEdit,
            canCreate: canCreateUnderLeaf(node),
            onCreateSubsystem: () => {
                if (!isSystemLevel(node.systemLevel)) return
                void handleCreateSubsystem(node.uid, node.name, node.systemLevel)
            },
        }),
        [canEdit, handleCreateSubsystem],
    )

    return { getHierarchyMenu }
}

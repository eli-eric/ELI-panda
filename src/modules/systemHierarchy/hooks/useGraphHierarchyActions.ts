import { useCallback, useMemo } from 'react'

import type { SystemDetail } from '@/modules/shared/system/system-detail/types'
import { isSystemLevel } from '@/types/constants/systemLevel'

import type { GraphNodeHierarchyMenu, RelationshipGraphNode } from '../types/graph'
import {
    canCreateUnderLeaf,
    collectConvertibleToLeafUids,
    collectTreeNodeUids,
    getGraphNodeFlagState,
} from '../utils/predicates'
import { useSystemHierarchy } from './queries/useSystemHierarchy'
import { useCreateSubsystemAction } from './useCreateSubsystemAction'
import { useTreeNodeFlagAction } from './useTreeNodeFlagAction'

interface UseGraphHierarchyActionsOptions {
    /** the graph refreshes / expands instead of navigating away */
    onCreated: (created: SystemDetail) => void
}

/**
 * Create subsystem + folder/leaf conversion for graph nodes, on the same hooks and rules
 * as the tree and the leaves table. The graph payload has no folder flag or child count,
 * so those come from the hierarchy tree query (see `getGraphNodeFlagState`).
 */
export const useGraphHierarchyActions = ({ onCreated }: UseGraphHierarchyActionsOptions) => {
    const { handleCreateSubsystem } = useCreateSubsystemAction({ onCreated })
    const { canEdit, handleConvertToFolder, handleConvertToLeaf } = useTreeNodeFlagAction()
    const { nodes, isLoading, isFetching, error } = useSystemHierarchy()

    const flagContext = useMemo(
        () => ({
            // a refetch means the cached tree may be stale (e.g. right after a convert)
            isHierarchyReady: !isLoading && !isFetching && !error,
            treeNodeUids: collectTreeNodeUids(nodes),
            convertibleToLeafUids: collectConvertibleToLeafUids(nodes),
        }),
        [nodes, isLoading, isFetching, error],
    )

    const getHierarchyMenu = useCallback(
        (node: RelationshipGraphNode): GraphNodeHierarchyMenu => {
            const flag = getGraphNodeFlagState(node.uid, flagContext)
            return {
                canEdit: !!canEdit,
                canCreate: canCreateUnderLeaf(node),
                isFlagKnown: flag.isKnown,
                canConvertToFolder: flag.canConvertToFolder,
                canConvertToLeaf: flag.canConvertToLeaf,
                onCreateSubsystem: () => {
                    if (!isSystemLevel(node.systemLevel)) return
                    void handleCreateSubsystem(node.uid, node.name, node.systemLevel)
                },
                onConvertToFolder: () => void handleConvertToFolder(node.uid, node.name),
                onConvertToLeaf: () => void handleConvertToLeaf(node.uid, node.name),
            }
        },
        [flagContext, canEdit, handleCreateSubsystem, handleConvertToFolder, handleConvertToLeaf],
    )

    return { getHierarchyMenu }
}

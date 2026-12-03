import type { Edge } from '@xyflow/react'
import type { ComponentType, MouseEvent } from 'react'
import { useCallback } from 'react'

import { EdgeDetailSheet } from '../components/graph/EdgeDetailSheet.comp'
import type { RelationshipGraphEdge, RelationshipGraphNode } from '../types/graph'

interface UseRelationshipGraphInteractionsParams {
    mergedNodes: RelationshipGraphNode[]
    mergedEdges: RelationshipGraphEdge[]
    selectLeaf: (uid: string) => void
    openSystemEdit: (uid: string) => void
    openModal: (
        type: 'sheet' | 'dialog',
        config: {
            id?: string
            component: ComponentType<any>
            props?: Record<string, unknown>
        },
    ) => string
}

// A plain node click does nothing (opening the Edit sheet on click was disruptive):
// detail and edit are reached from the node's context menu.
interface UseRelationshipGraphInteractionsResult {
    handleViewDetail: (uid: string) => void
    handleEdit: (uid: string) => void
    handleEdgeClick: (_event: MouseEvent, edge: Edge) => void
}

export const useRelationshipGraphInteractions = ({
    mergedNodes,
    mergedEdges,
    selectLeaf,
    openSystemEdit,
    openModal,
}: UseRelationshipGraphInteractionsParams): UseRelationshipGraphInteractionsResult => {
    const handleViewDetail = useCallback(
        (uid: string) => {
            selectLeaf(uid)
        },
        [selectLeaf],
    )

    const handleEdit = useCallback((uid: string) => openSystemEdit(uid), [openSystemEdit])

    const handleEdgeClick = useCallback(
        (_event: MouseEvent, edge: Edge) => {
            const apiEdge = mergedEdges.find(item => item.uid === edge.id)
            if (!apiEdge) return

            const sourceNode = mergedNodes.find(item => item.uid === apiEdge.source)
            const targetNode = mergedNodes.find(item => item.uid === apiEdge.target)

            openModal('sheet', {
                id: `edge-detail-${edge.id}`,
                component: EdgeDetailSheet,
                props: {
                    edge: apiEdge,
                    sourceName: sourceNode?.name ?? apiEdge.source,
                    targetName: targetNode?.name ?? apiEdge.target,
                    side: 'right',
                },
            })
        },
        [mergedEdges, mergedNodes, openModal],
    )

    return {
        handleViewDetail,
        handleEdit,
        handleEdgeClick,
    }
}

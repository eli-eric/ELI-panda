import { useCallback } from 'react'

import type { SystemDetail } from '@/modules/shared/system/system-detail/types'

import type { RelationshipGraphEdge, RelationshipGraphNode } from '../types/graph'
import { withoutGraphNode } from '../utils/graphTransformers'

interface UseGraphMutationRefreshParams {
    expandedNodes: RelationshipGraphNode[]
    expandedEdges: RelationshipGraphEdge[]
    setExpanded: (nodes: RelationshipGraphNode[], edges: RelationshipGraphEdge[]) => void
    unregisterExpandedScopeUid: (uid: string) => void
    handleExpand: (uid: string, forceRefresh?: boolean) => Promise<void>
    refreshGraph: () => Promise<void>
    onGraphChanged: () => void
}

/**
 * Keeps the graph's local expansion state in step with hierarchy mutations made from it.
 * The mutations already invalidate `RELATIONSHIP_GRAPH_QUERY_KEY` (root graph refetch).
 */
export const useGraphMutationRefresh = ({
    expandedNodes,
    expandedEdges,
    setExpanded,
    unregisterExpandedScopeUid,
    handleExpand,
    refreshGraph,
    onGraphChanged,
}: UseGraphMutationRefreshParams) => {
    // A new child shows once its parent's neighbourhood is re-fetched (as after paste);
    // a root system has no parent to expand → full refresh.
    const handleSystemCreated = useCallback(
        (created: SystemDetail) => {
            if (created.parentUid) void handleExpand(created.parentUid, true)
            else void refreshGraph()
        },
        [handleExpand, refreshGraph],
    )

    // The expansion state must drop the node too, and its own scope must not be
    // re-fetched by the expanded-scope reload (404).
    const handleSystemDeleted = useCallback(
        (uid: string) => {
            unregisterExpandedScopeUid(uid)
            const pruned = withoutGraphNode(expandedNodes, expandedEdges, uid)
            setExpanded(pruned.nodes, pruned.edges)
            onGraphChanged()
        },
        [unregisterExpandedScopeUid, expandedNodes, expandedEdges, setExpanded, onGraphChanged],
    )

    return { handleSystemCreated, handleSystemDeleted }
}

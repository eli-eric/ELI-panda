import { useCallback, useMemo, useState } from 'react'

import { useSystemEditSheet } from '@/modules/shared/system/system-edit/useSystemEditSheet'
import { useDynamicModalStore } from '@/store/useDynamicModalStore'

import type { GraphLayoutMode, RelationshipGraphEdge, RelationshipGraphNode } from '../types/graph'
import { isNodeScopeKey, toGraphScopeKey } from '../utils/graphScope'
import { useRelationshipGraph } from './queries/useRelationshipGraph'
import { useDeleteSystemAction } from './useDeleteSystemAction'
import type { GraphFiltersApi } from './useGraphFilters'
import { useGraphHierarchyActions } from './useGraphHierarchyActions'
import { useGraphMutationRefresh } from './useGraphMutationRefresh'
import { useHierarchyNavigation } from './useHierarchyNavigation'
import { useRelationshipGraphApiQuery } from './useRelationshipGraphApiQuery'
import { useRelationshipGraphExpansionActions } from './useRelationshipGraphExpansionActions'
import { useRelationshipGraphFlow } from './useRelationshipGraphFlow'
import { useRelationshipGraphInteractions } from './useRelationshipGraphInteractions'
import { useRelationshipGraphScopes } from './useRelationshipGraphScopes'
import { useRelationshipGraphViewModel } from './useRelationshipGraphViewModel'
import { useSystemCopyPaste } from './useSystemCopyPaste'

interface UseRelationshipGraphContainerStateParams {
    rootUid: string | null
    layoutMode: GraphLayoutMode
    setLayoutMode: (mode: GraphLayoutMode) => void
    expandedNodes: RelationshipGraphNode[]
    expandedEdges: RelationshipGraphEdge[]
    addExpanded: (nodes: RelationshipGraphNode[], edges: RelationshipGraphEdge[]) => void
    setExpanded: (nodes: RelationshipGraphNode[], edges: RelationshipGraphEdge[]) => void
    resetExpanded: () => void
    filtersHook: GraphFiltersApi
}

export const useRelationshipGraphContainerState = ({
    rootUid,
    layoutMode: storedLayoutMode,
    setLayoutMode: setStoredLayoutMode,
    expandedNodes,
    expandedEdges,
    addExpanded,
    setExpanded,
    resetExpanded,
    filtersHook,
}: UseRelationshipGraphContainerStateParams) => {
    const { selectLeaf } = useHierarchyNavigation()
    const { openModal } = useDynamicModalStore()
    const openSystemEdit = useSystemEditSheet()
    const [fitViewVersion, setFitViewVersion] = useState(0)
    const onGraphChanged = useCallback(() => {
        setFitViewVersion(version => version + 1)
    }, [])

    const graphUid = rootUid
    const graphScopeKey = useMemo(() => toGraphScopeKey(graphUid), [graphUid])

    const {
        filters,
        setSearch,
        toggleSystemLevel,
        setSystemType,
        toggleRelationshipType,
        resetFilters,
    } = filtersHook
    const { apiFilterQuery, filterQueryKey, initialScopeQuery } =
        useRelationshipGraphApiQuery(filters)

    const {
        nodes: apiNodes,
        edges: apiEdges,
        meta: apiMeta,
        isLoading,
        isFetching,
    } = useRelationshipGraph({
        systemUid: graphUid,
        query: apiFilterQuery,
        paged: true,
    })

    const {
        scopeStates,
        activeScopeKey,
        loadMoreLoading,
        expandedScopeUids,
        registerExpandedScopeUid,
        dropExpandedScope,
        setActiveScopeKey,
        setNodeScopeMeta,
        setNodeScopesMeta,
        applyPageToScopeState,
        setLoadMoreTypeLoading,
    } = useRelationshipGraphScopes({
        graphUid,
        filterQueryKey,
        graphScopeKey,
        apiMeta,
        resetGraphExpanded: resetExpanded,
    })

    const {
        mergedNodes,
        mergedEdges,
        visibleNodes,
        filteredEdges,
        hasGraphData,
        shouldFilterDisconnectedNodes,
        hiddenRelationshipsByNodeUid,
        loadMoreRows,
        visibleHiddenTotal,
        systemTypes,
    } = useRelationshipGraphViewModel({
        apiNodes,
        apiEdges,
        graphExpandedNodes: expandedNodes,
        graphExpandedEdges: expandedEdges,
        graphUid,
        expandedScopeUids,
        filters,
        scopeStates,
        activeScopeKey,
        graphScopeKey,
        loadMoreLoading,
    })

    const { handleViewDetail, handleEdit, handleEdgeClick } = useRelationshipGraphInteractions({
        mergedNodes,
        mergedEdges,
        selectLeaf,
        openSystemEdit,
        openModal,
    })

    const {
        handleExpand,
        handleLoadMore,
        handleNodeLoadMore,
        refreshGraph,
        handleNodeDeleted,
        isRefreshing: isRefreshingGraph,
    } = useRelationshipGraphExpansionActions({
        apiFilterQuery,
        initialScopeQuery,
        graphScopeKey,
        expandedScopeUids,
        expandedNodes,
        expandedEdges,
        activeScopeKey,
        scopeStates,
        relationshipTypeFilters: filters.relationshipTypes,
        addGraphExpanded: addExpanded,
        setGraphExpanded: setExpanded,
        registerExpandedScopeUid,
        dropExpandedScope,
        setNodeScopeMeta,
        setNodeScopesMeta,
        applyPageToScopeState,
        setLoadMoreTypeLoading,
        setActiveScopeKey,
        onGraphChanged,
    })

    const { copiedSystemUid, canEdit, handleCopySystem, handlePasteSystem } = useSystemCopyPaste({
        onExpandNode: handleExpand,
    })

    // graph mutations stay in the graph and keep its expansion state in step
    const { handleSystemCreated, handleSystemDeleted } = useGraphMutationRefresh({
        handleExpand,
        handleNodeDeleted,
    })
    const { getHierarchyMenu } = useGraphHierarchyActions({ onCreated: handleSystemCreated })
    const { handleDeleteSystem } = useDeleteSystemAction({ onDeleted: handleSystemDeleted })

    const { layoutMode, systemLevels, rfNodes, rfEdges, handleLayoutChange } =
        useRelationshipGraphFlow({
            visibleNodes,
            filteredEdges,
            hiddenRelationshipsByNodeUid,
            graphLayoutMode: storedLayoutMode,
            setGraphLayoutMode: setStoredLayoutMode,
            onExpand: handleExpand,
            onNodeLoadMore: handleNodeLoadMore,
            onViewDetail: handleViewDetail,
            onEdit: handleEdit,
            getHierarchyMenu,
            onCopySystem: canEdit ? handleCopySystem : undefined,
            onPasteSystem: canEdit ? handlePasteSystem : undefined,
            onDeleteSystem: canEdit ? handleDeleteSystem : undefined,
            copiedSystemUid,
            onGraphChanged,
        })

    const onBackToGraph = useCallback(() => {
        setActiveScopeKey(graphScopeKey)
    }, [graphScopeKey, setActiveScopeKey])

    const headerProps = useMemo(
        () => ({
            filters,
            systemTypes,
            systemLevels,
            layoutMode,
            onLayoutChange: handleLayoutChange,
            onSearchChange: setSearch,
            onToggleSystemLevel: toggleSystemLevel,
            onSystemTypeChange: setSystemType,
            onToggleRelationshipType: toggleRelationshipType,
            onResetFilters: resetFilters,
            onRefresh: () => void refreshGraph(),
            // the whole refresh (root + expanded scopes), not only the root query
            isRefreshing: isRefreshingGraph || isFetching,
        }),
        [
            filters,
            systemTypes,
            systemLevels,
            layoutMode,
            handleLayoutChange,
            setSearch,
            toggleSystemLevel,
            setSystemType,
            toggleRelationshipType,
            resetFilters,
            refreshGraph,
            isRefreshingGraph,
            isFetching,
        ],
    )

    const canvasProps = useMemo(
        () => ({
            nodes: rfNodes,
            edges: rfEdges,
            isLoading: isLoading && !hasGraphData,
            isRefreshing: isFetching && hasGraphData,
            isRelationshipFilterActive: shouldFilterDisconnectedNodes,
            fitViewVersion,
            hiddenTotal: visibleHiddenTotal,
            rows: loadMoreRows,
            showBackToGraph: isNodeScopeKey(activeScopeKey ?? graphScopeKey),
            onBackToGraph,
            onLoadMore: handleLoadMore,
            onEdgeClick: handleEdgeClick,
        }),
        [
            rfNodes,
            rfEdges,
            isLoading,
            hasGraphData,
            isFetching,
            shouldFilterDisconnectedNodes,
            fitViewVersion,
            visibleHiddenTotal,
            loadMoreRows,
            activeScopeKey,
            graphScopeKey,
            onBackToGraph,
            handleLoadMore,
            handleEdgeClick,
        ],
    )

    return {
        headerProps,
        canvasProps,
    }
}

import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import type { SystemGraphResponse } from '@/modules/shared/d3/graph/types'
import { isNotFoundError } from '@/modules/shared/system/system-detail/utils/systemErrors'
import { queryFetcher } from '@/utils/fetcher'

import {
    RELATIONSHIP_GRAPH_LOAD_MORE_LIMIT,
    RELATIONSHIP_GRAPH_QUERY_KEY,
} from '../types/constants'
import type {
    RelationshipGraphEdge,
    RelationshipGraphMeta,
    RelationshipGraphNode,
    RelationshipGraphPage,
} from '../types/graph'
import {
    compareRelationshipTypesByRank,
    scopeKeyToUid,
    type ScopeState,
    toNodeScopeKey,
} from '../utils/graphScope'
import { fromSystemGraphResponse, withoutGraphNode } from '../utils/graphTransformers'

interface UseRelationshipGraphExpansionActionsParams {
    apiFilterQuery: Record<string, string>
    initialScopeQuery: Record<string, string | number | boolean>
    graphScopeKey: string
    expandedScopeUids: string[]
    expandedNodes: RelationshipGraphNode[]
    expandedEdges: RelationshipGraphEdge[]
    activeScopeKey: string | null
    scopeStates: Record<string, ScopeState>
    relationshipTypeFilters: string[]
    addGraphExpanded: (nodes: RelationshipGraphNode[], edges: RelationshipGraphEdge[]) => void
    setGraphExpanded: (nodes: RelationshipGraphNode[], edges: RelationshipGraphEdge[]) => void
    registerExpandedScopeUid: (uid: string) => void
    dropExpandedScope: (uid: string) => void
    setNodeScopeMeta: (uid: string, meta?: RelationshipGraphMeta) => void
    setNodeScopesMeta: (nodeScopes: Record<string, RelationshipGraphMeta | undefined>) => void
    applyPageToScopeState: (scopeKey: string, page: RelationshipGraphPage) => void
    setLoadMoreTypeLoading: (scopeKey: string, type: string, isLoading: boolean) => void
    setActiveScopeKey: (scopeKey: string | null) => void
    onGraphChanged: () => void
}

interface UseRelationshipGraphExpansionActionsResult {
    handleExpand: (uid: string, forceRefresh?: boolean) => Promise<void>
    handleLoadMore: (type: string) => void
    handleNodeLoadMore: (uid: string) => void
    refreshGraph: () => Promise<void>
    handleNodeDeleted: (uid: string) => Promise<void>
    isRefreshing: boolean
}

export const useRelationshipGraphExpansionActions = ({
    apiFilterQuery,
    initialScopeQuery,
    graphScopeKey,
    expandedScopeUids,
    expandedNodes,
    expandedEdges,
    activeScopeKey,
    scopeStates,
    relationshipTypeFilters,
    addGraphExpanded,
    setGraphExpanded,
    registerExpandedScopeUid,
    dropExpandedScope,
    setNodeScopeMeta,
    setNodeScopesMeta,
    applyPageToScopeState,
    setLoadMoreTypeLoading,
    setActiveScopeKey,
    onGraphChanged,
}: UseRelationshipGraphExpansionActionsParams): UseRelationshipGraphExpansionActionsResult => {
    const queryClient = useQueryClient()

    const fetchGraphData = useCallback(
        async (uid: string, query?: Record<string, string | number | boolean>) => {
            const raw = await queryClient.fetchQuery({
                queryKey: [RELATIONSHIP_GRAPH_QUERY_KEY, { uid, query }],
                queryFn: queryFetcher<SystemGraphResponse>('systemGraph'),
            })

            return fromSystemGraphResponse(raw)
        },
        [queryClient],
    )

    // Latest values for async writers: a reload must not act on the scope list or the
    // expansion state captured when it (or a context-menu click) started.
    const scopeUidsRef = useRef(expandedScopeUids)
    scopeUidsRef.current = expandedScopeUids
    const expansionRef = useRef({ nodes: expandedNodes, edges: expandedEdges })
    expansionRef.current = { nodes: expandedNodes, edges: expandedEdges }
    // Nodes / edges added by load-more on the ROOT scope — no node scope reproduces them,
    // so a reload keeps them explicitly.
    const rootLoadMoreRef = useRef<{
        nodes: RelationshipGraphNode[]
        edges: RelationshipGraphEdge[]
    }>({
        nodes: [],
        edges: [],
    })
    // Bumped by every write to the expansion state; an async reload writes only if it is
    // still the latest (a newer expand / reload / delete wins).
    const generationRef = useRef(0)

    // a different graph root starts without root load-more nodes
    useEffect(() => {
        rootLoadMoreRef.current = { nodes: [], edges: [] }
    }, [graphScopeKey])
    const [refreshCount, setRefreshCount] = useState(0)

    /**
     * Re-fetches every expanded node scope and replaces the expansion state with the
     * successful results plus the root load-more nodes. A scope whose system is gone
     * (404, e.g. a deleted descendant) is dropped; other failures are reported and the
     * scope kept for the next reload. `force` writes even with no scope left (clears
     * orphans after a delete / on Refresh).
     */
    const reloadExpandedScopes = useCallback(
        async ({ force = false, skipUids = [] as string[] } = {}) => {
            const uids = scopeUidsRef.current.filter(uid => !skipUids.includes(uid))
            // a no-op reload must not invalidate one in flight
            if (uids.length === 0 && !force) return
            const generation = ++generationRef.current

            const settled = await Promise.allSettled(
                uids.map(uid => fetchGraphData(uid, initialScopeQuery)),
            )
            if (generation !== generationRef.current) return

            const seenNodes = new Set<string>()
            const seenEdges = new Set<string>()
            const nextNodes: RelationshipGraphNode[] = []
            const nextEdges: RelationshipGraphEdge[] = []
            const collect = (nodes: RelationshipGraphNode[], edges: RelationshipGraphEdge[]) => {
                nodes.forEach(node => {
                    if (seenNodes.has(node.uid)) return
                    seenNodes.add(node.uid)
                    nextNodes.push(node)
                })
                edges.forEach(edge => {
                    if (seenEdges.has(edge.uid)) return
                    seenEdges.add(edge.uid)
                    nextEdges.push(edge)
                })
            }

            const nextNodeScopes: Record<string, RelationshipGraphMeta | undefined> = {}
            let failed = 0
            settled.forEach((result, index) => {
                const uid = uids[index]
                if (result.status === 'fulfilled') {
                    collect(result.value.nodes, result.value.links)
                    nextNodeScopes[uid] = result.value.meta
                } else if (isNotFoundError(result.reason)) {
                    dropExpandedScope(uid)
                } else {
                    failed += 1
                }
            })
            collect(rootLoadMoreRef.current.nodes, rootLoadMoreRef.current.edges)

            setGraphExpanded(nextNodes, nextEdges)
            setNodeScopesMeta(nextNodeScopes)
            onGraphChanged()
            if (failed > 0) toast.error('Failed to reload part of the expanded graph')
        },
        [
            dropExpandedScope,
            fetchGraphData,
            initialScopeQuery,
            onGraphChanged,
            setGraphExpanded,
            setNodeScopesMeta,
        ],
    )

    useEffect(() => {
        void reloadExpandedScopes()
        // a scope change (expand / drop) re-runs the reload; the generation guard
        // replaces the old cancellation flag
    }, [expandedScopeUids, reloadExpandedScopes])

    const trackRefresh = useCallback(async (work: () => Promise<void>) => {
        setRefreshCount(count => count + 1)
        try {
            await work()
        } finally {
            setRefreshCount(count => count - 1)
        }
    }, [])

    /** Manual / post-mutation refresh: refetch the root graph and every expanded scope. */
    const refreshGraph = useCallback(
        () =>
            trackRefresh(async () => {
                await queryClient.invalidateQueries({ queryKey: [RELATIONSHIP_GRAPH_QUERY_KEY] })
                await reloadExpandedScopes({ force: true })
            }),
        [trackRefresh, queryClient, reloadExpandedScopes],
    )

    /**
     * A (recursive) delete: drop the node's scope and the node itself right away, then
     * reload — descendant scopes come back 404 and are dropped, orphans disappear.
     */
    const handleNodeDeleted = useCallback(
        (uid: string) =>
            trackRefresh(async () => {
                dropExpandedScope(uid)
                generationRef.current += 1
                const pruned = withoutGraphNode(
                    expansionRef.current.nodes,
                    expansionRef.current.edges,
                    uid,
                )
                setGraphExpanded(pruned.nodes, pruned.edges)
                rootLoadMoreRef.current = withoutGraphNode(
                    rootLoadMoreRef.current.nodes,
                    rootLoadMoreRef.current.edges,
                    uid,
                )
                await reloadExpandedScopes({ force: true, skipUids: [uid] })
            }),
        [trackRefresh, dropExpandedScope, setGraphExpanded, reloadExpandedScopes],
    )

    const loadMoreForScope = useCallback(
        async (scopeKey: string, type: string) => {
            const uid = scopeKeyToUid(scopeKey)
            if (!uid) return

            const stat = scopeStates[scopeKey]?.relationshipStats[type]
            const offset = stat?.returned ?? 0

            try {
                setLoadMoreTypeLoading(scopeKey, type, true)

                const data = await fetchGraphData(uid, {
                    ...apiFilterQuery,
                    relationshipType: type,
                    offset,
                    limit: RELATIONSHIP_GRAPH_LOAD_MORE_LIMIT,
                })

                generationRef.current += 1
                addGraphExpanded(data.nodes, data.links)
                if (scopeKey === graphScopeKey) {
                    rootLoadMoreRef.current = {
                        nodes: [...rootLoadMoreRef.current.nodes, ...data.nodes],
                        edges: [...rootLoadMoreRef.current.edges, ...data.links],
                    }
                }
                if (data.page) {
                    applyPageToScopeState(scopeKey, data.page)
                }
                onGraphChanged()
            } catch (error) {
                toast.error(
                    error instanceof Error
                        ? `Failed to load more relationships: ${error.message}`
                        : 'Failed to load more relationships',
                )
            } finally {
                setLoadMoreTypeLoading(scopeKey, type, false)
            }
        },
        [
            addGraphExpanded,
            apiFilterQuery,
            applyPageToScopeState,
            fetchGraphData,
            graphScopeKey,
            onGraphChanged,
            scopeStates,
            setLoadMoreTypeLoading,
        ],
    )

    const handleExpand = useCallback(
        async (uid: string, forceRefresh?: boolean) => {
            const scopeKey = toNodeScopeKey(uid)

            if (expandedScopeUids.includes(uid) && !forceRefresh) {
                setActiveScopeKey(scopeKey)
                return
            }

            try {
                const data = await fetchGraphData(uid, initialScopeQuery)
                generationRef.current += 1
                addGraphExpanded(data.nodes, data.links)
                registerExpandedScopeUid(uid)
                setNodeScopeMeta(uid, data.meta)
                setActiveScopeKey(scopeKey)
                onGraphChanged()
            } catch (error) {
                toast.error(
                    error instanceof Error
                        ? `Failed to expand graph: ${error.message}`
                        : 'Failed to expand graph',
                )
            }
        },
        [
            addGraphExpanded,
            expandedScopeUids,
            fetchGraphData,
            initialScopeQuery,
            onGraphChanged,
            registerExpandedScopeUid,
            setActiveScopeKey,
            setNodeScopeMeta,
        ],
    )

    const handleLoadMore = useCallback(
        (type: string) => {
            const scopeKey = activeScopeKey ?? graphScopeKey
            void loadMoreForScope(scopeKey, type)
        },
        [activeScopeKey, graphScopeKey, loadMoreForScope],
    )

    const handleNodeLoadMore = useCallback(
        (uid: string) => {
            const scopeKey = toNodeScopeKey(uid)
            const nodeScope = scopeStates[scopeKey]
            if (!nodeScope) return

            const relationshipFilterSet =
                relationshipTypeFilters.length > 0 ? new Set(relationshipTypeFilters) : null

            const nextType = Object.entries(nodeScope.relationshipStats)
                .filter(([, stat]) => stat.hasMore)
                .filter(([type]) => !relationshipFilterSet || relationshipFilterSet.has(type))
                .sort(([typeA], [typeB]) => compareRelationshipTypesByRank(typeA, typeB))[0]?.[0]

            if (!nextType) return

            setActiveScopeKey(scopeKey)
            void loadMoreForScope(scopeKey, nextType)
        },
        [loadMoreForScope, relationshipTypeFilters, scopeStates, setActiveScopeKey],
    )

    return {
        handleExpand,
        handleLoadMore,
        handleNodeLoadMore,
        refreshGraph,
        handleNodeDeleted,
        isRefreshing: refreshCount > 0,
    }
}

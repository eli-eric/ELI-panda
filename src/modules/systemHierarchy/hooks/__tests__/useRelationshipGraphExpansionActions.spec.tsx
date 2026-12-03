import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'

import { queryFetcher } from '@/utils/fetcher'

import { RELATIONSHIP_GRAPH_QUERY_KEY } from '../../types/constants'
import type { RelationshipGraphEdge, RelationshipGraphNode } from '../../types/graph'
import { useRelationshipGraphExpansionActions } from '../useRelationshipGraphExpansionActions'

jest.mock('@/utils/fetcher', () => ({ queryFetcher: jest.fn() }))
jest.mock('sonner', () => ({ toast: { error: jest.fn() } }))

const mockQueryFetcher = queryFetcher as jest.Mock

const systemNode = (uid: string) => ({
    uid,
    name: uid,
    label: 'System',
    properties: { systemLevel: 'KEY_SYSTEMS' },
})

const notFound = () => Object.assign(new Error('Not found'), { status: 404 })
const serverError = () => Object.assign(new Error('Boom'), { status: 500 })

// uid → raw graph (or a function producing one, possibly throwing / pending)
let server: Record<string, () => unknown>

const scopeGraph =
    (uid: string, ...children: string[]) =>
    () => ({
        nodes: [systemNode(uid), ...children.map(systemNode)],
        links: children.map(child => ({
            uid: `${uid}-${child}`,
            source: uid,
            target: child,
            type: 'HAS_SUBSYSTEM',
        })),
    })

const makeParams = (overrides: Record<string, unknown> = {}) => {
    const state = {
        nodes: [] as RelationshipGraphNode[],
        edges: [] as RelationshipGraphEdge[],
    }
    const setGraphExpanded = jest.fn((nodes, edges) => {
        state.nodes = nodes
        state.edges = edges
    })
    const addGraphExpanded = jest.fn((nodes: RelationshipGraphNode[], edges) => {
        state.nodes = [
            ...state.nodes,
            ...nodes.filter(n => !state.nodes.some(s => s.uid === n.uid)),
        ]
        state.edges = [...state.edges, ...edges]
    })
    return {
        state,
        params: {
            apiFilterQuery: {},
            initialScopeQuery: {},
            graphScopeKey: 'graph:root',
            expandedScopeUids: [] as string[],
            expandedNodes: state.nodes,
            expandedEdges: state.edges,
            activeScopeKey: 'graph:root',
            scopeStates: {},
            relationshipTypeFilters: [],
            addGraphExpanded,
            setGraphExpanded,
            registerExpandedScopeUid: jest.fn(),
            dropExpandedScope: jest.fn(),
            setNodeScopeMeta: jest.fn(),
            setNodeScopesMeta: jest.fn(),
            applyPageToScopeState: jest.fn(),
            setLoadMoreTypeLoading: jest.fn(),
            setActiveScopeKey: jest.fn(),
            onGraphChanged: jest.fn(),
            ...overrides,
        },
    }
}

let queryClient: QueryClient
const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
)

type Params = ReturnType<typeof makeParams>['params']

// Scope list lives in state like in the real scopes hook: dropping one re-renders and
// re-runs the reload effect.
const renderActions = (params: Params) =>
    renderHook(
        () => {
            const [scopes, setScopes] = useState(params.expandedScopeUids)
            // stable like the real scopes hook's callback
            const dropExpandedScope = useCallback((uid: string) => {
                params.dropExpandedScope(uid)
                setScopes(prev => prev.filter(scope => scope !== uid))
            }, [])
            return useRelationshipGraphExpansionActions({
                ...params,
                expandedScopeUids: scopes,
                dropExpandedScope,
            })
        },
        { wrapper },
    )

const lastWrittenUids = (setGraphExpanded: jest.Mock) =>
    (setGraphExpanded.mock.calls.at(-1)?.[0] as RelationshipGraphNode[]).map(node => node.uid)

beforeEach(() => {
    jest.clearAllMocks()
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    server = {}
    mockQueryFetcher.mockReturnValue(({ queryKey }: { queryKey: [string, { uid: string }] }) => {
        const handler = server[queryKey[1].uid]
        if (!handler) throw notFound()
        return handler()
    })
})

describe('useRelationshipGraphExpansionActions', () => {
    it('refreshGraph invalidates the graph queries and reloads the expanded scopes', async () => {
        server.x = scopeGraph('x', 'x-child-v0')
        const { params } = makeParams({ expandedScopeUids: ['x'] })
        const invalidate = jest.spyOn(queryClient, 'invalidateQueries')
        const { result } = renderActions(params)
        await waitFor(() => expect(params.setGraphExpanded).toHaveBeenCalledTimes(1))

        server.x = scopeGraph('x', 'x-child-v1')
        await act(async () => {
            await result.current.refreshGraph()
        })

        expect(invalidate).toHaveBeenCalledWith({ queryKey: [RELATIONSHIP_GRAPH_QUERY_KEY] })
        expect(lastWrittenUids(params.setGraphExpanded)).toContain('x-child-v1')
    })

    it('builds the graph from the scopes that loaded and drops the ones that are gone', async () => {
        server.a = scopeGraph('a', 'a1')
        // b was deleted on the server
        const { params } = makeParams({ expandedScopeUids: ['a', 'b'] })
        renderActions(params)

        await waitFor(() => expect(params.setGraphExpanded).toHaveBeenCalled())
        expect(lastWrittenUids(params.setGraphExpanded)).toEqual(['a', 'a1'])
        expect(params.dropExpandedScope).toHaveBeenCalledWith('b')
        expect(params.dropExpandedScope).not.toHaveBeenCalledWith('a')
        expect(toast.error).not.toHaveBeenCalled()
    })

    it('keeps a scope that failed for another reason and reports it', async () => {
        server.a = scopeGraph('a', 'a1')
        server.b = () => {
            throw serverError()
        }
        const { params } = makeParams({ expandedScopeUids: ['a', 'b'] })
        renderActions(params)

        await waitFor(() => expect(params.setGraphExpanded).toHaveBeenCalled())
        expect(lastWrittenUids(params.setGraphExpanded)).toEqual(['a', 'a1'])
        expect(params.dropExpandedScope).not.toHaveBeenCalled()
        expect(toast.error).toHaveBeenCalled()
    })

    describe('handleNodeDeleted', () => {
        it('drops an expanded node with expanded descendants without a failing reload', async () => {
            server.a = scopeGraph('a', 'b')
            server.b = scopeGraph('b', 'c')
            server.other = scopeGraph('other', 'o1')
            const { params } = makeParams({ expandedScopeUids: ['other', 'a', 'b'] })
            const { result } = renderActions(params)
            await waitFor(() => expect(params.setGraphExpanded).toHaveBeenCalledTimes(1))

            // recursive delete of a removes b too
            delete server.a
            delete server.b
            await act(async () => {
                await result.current.handleNodeDeleted('a')
            })

            expect(params.dropExpandedScope).toHaveBeenCalledWith('a')
            expect(params.dropExpandedScope).toHaveBeenCalledWith('b')
            expect(lastWrittenUids(params.setGraphExpanded)).toEqual(['other', 'o1'])
            expect(toast.error).not.toHaveBeenCalled()
        })

        it('clears the orphans of the last expanded scope but keeps root load-more nodes', async () => {
            server.root = () => ({ nodes: [systemNode('root'), systemNode('r1')], links: [] })
            server.x = scopeGraph('x', 'x1')
            const scopeStates = {
                'graph:root': {
                    relationshipStats: { IS_COOLED_FROM: { total: 5, returned: 1, hasMore: true } },
                },
            }
            const { params } = makeParams({ expandedScopeUids: ['x'], scopeStates })
            const { result } = renderActions(params)
            await waitFor(() => expect(params.setGraphExpanded).toHaveBeenCalledTimes(1))
            await act(async () => {
                result.current.handleLoadMore('IS_COOLED_FROM')
            })
            await waitFor(() => expect(params.addGraphExpanded).toHaveBeenCalled())

            delete server.x
            await act(async () => {
                await result.current.handleNodeDeleted('x')
            })

            expect(params.dropExpandedScope).toHaveBeenCalledWith('x')
            const written = lastWrittenUids(params.setGraphExpanded)
            expect(written).toEqual(expect.arrayContaining(['root', 'r1']))
            expect(written).not.toContain('x1')
            expect(written).not.toContain('x')
        })
    })

    it('a refresh overtaken by an expand does not overwrite it', async () => {
        server.x = scopeGraph('x', 'x1')
        const { params } = makeParams({ expandedScopeUids: ['x'] })
        const { result } = renderActions(params)
        await waitFor(() => expect(params.setGraphExpanded).toHaveBeenCalledTimes(1))

        let release: () => void = () => {}
        const gate = new Promise<void>(resolve => {
            release = resolve
        })
        server.x = () => gate.then(() => scopeGraph('x', 'stale')())
        server.y = scopeGraph('y', 'y1')

        let refresh: Promise<void> = Promise.resolve()
        act(() => {
            refresh = result.current.refreshGraph()
        })
        expect(result.current.isRefreshing).toBe(true)
        await act(async () => {
            await result.current.handleExpand('y')
        })
        await act(async () => {
            release()
            await refresh
        })

        expect(params.setGraphExpanded).toHaveBeenCalledTimes(1)
        expect(params.addGraphExpanded).toHaveBeenCalled()
        expect(result.current.isRefreshing).toBe(false)
    })
})

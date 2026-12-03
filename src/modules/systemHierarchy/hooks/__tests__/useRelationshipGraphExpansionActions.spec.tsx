import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'

import { queryFetcher } from '@/utils/fetcher'

import { RELATIONSHIP_GRAPH_QUERY_KEY } from '../../types/constants'
import { useRelationshipGraphExpansionActions } from '../useRelationshipGraphExpansionActions'

jest.mock('@/utils/fetcher', () => ({ queryFetcher: jest.fn() }))
jest.mock('sonner', () => ({ toast: { error: jest.fn() } }))

const mockQueryFetcher = queryFetcher as jest.Mock

let version = 0
const rawGraph = (uid: string) => ({
    nodes: [
        { uid, name: uid, label: 'System', properties: { systemLevel: 'KEY_SYSTEMS' } },
        {
            uid: `${uid}-child-v${version}`,
            name: 'child',
            label: 'System',
            properties: { systemLevel: 'KEY_SYSTEMS' },
        },
    ],
    links: [],
})

const params = () => ({
    apiFilterQuery: {},
    initialScopeQuery: {},
    graphScopeKey: 'graph:root',
    expandedScopeUids: ['x'],
    activeScopeKey: null,
    scopeStates: {},
    relationshipTypeFilters: [],
    addGraphExpanded: jest.fn(),
    setGraphExpanded: jest.fn(),
    registerExpandedScopeUid: jest.fn(),
    setNodeScopeMeta: jest.fn(),
    setNodeScopesMeta: jest.fn(),
    applyPageToScopeState: jest.fn(),
    setLoadMoreTypeLoading: jest.fn(),
    setActiveScopeKey: jest.fn(),
    onGraphChanged: jest.fn(),
})

describe('useRelationshipGraphExpansionActions refreshGraph', () => {
    it('invalidates the graph queries and reloads the expanded scopes from the server', async () => {
        version = 0
        mockQueryFetcher.mockReturnValue(({ queryKey }: { queryKey: [string, { uid: string }] }) =>
            rawGraph(queryKey[1].uid),
        )
        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
        const invalidate = jest.spyOn(queryClient, 'invalidateQueries')
        const wrapper = ({ children }: PropsWithChildren) => (
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        )
        const p = params()
        const { result } = renderHook(() => useRelationshipGraphExpansionActions(p), { wrapper })
        await waitFor(() => expect(p.setGraphExpanded).toHaveBeenCalledTimes(1))

        version = 1
        await act(async () => {
            await result.current.refreshGraph()
        })

        expect(invalidate).toHaveBeenCalledWith({ queryKey: [RELATIONSHIP_GRAPH_QUERY_KEY] })
        expect(p.setGraphExpanded).toHaveBeenCalledTimes(2)
        const [nodes] = p.setGraphExpanded.mock.calls[1]
        expect(nodes.map((node: { uid: string }) => node.uid)).toContain('x-child-v1')
        expect(p.onGraphChanged).toHaveBeenCalled()
    })
})

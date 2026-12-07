import { QueryClient } from '@tanstack/react-query'

import { makeSystemDetail } from '@/testutils/factories/systemDetail'
import {
    HIERARCHY_QUERY_KEY,
    LEAVES_COUNT_QUERY_KEY,
    LEAVES_QUERY_KEY,
    RELATIONSHIP_GRAPH_QUERY_KEY,
} from '@/utils/query/queryKeys'

import { refreshAfterSystemWrite } from '../refreshAfterSystemWrite'

const invalidatedRoots = (spy: jest.SpyInstance) =>
    spy.mock.calls.map(([filters]) => (filters as { queryKey: unknown[] }).queryKey[0])

describe('refreshAfterSystemWrite', () => {
    let queryClient: QueryClient
    let invalidate: jest.SpyInstance

    beforeEach(() => {
        queryClient = new QueryClient()
        invalidate = jest.spyOn(queryClient, 'invalidateQueries')
    })

    it('refreshes the tree, leaves and leaves counts when the folder flag changes', () => {
        refreshAfterSystemWrite(queryClient, makeSystemDetail({ isTreeNode: true }), ['isTreeNode'])

        const roots = invalidatedRoots(invalidate)
        expect(roots).toEqual(
            expect.arrayContaining([
                HIERARCHY_QUERY_KEY,
                RELATIONSHIP_GRAPH_QUERY_KEY,
                LEAVES_QUERY_KEY,
                LEAVES_COUNT_QUERY_KEY,
            ]),
        )
    })

    it('leaves the tree alone for a non-tree field', () => {
        refreshAfterSystemWrite(queryClient, makeSystemDetail(), ['description'])

        const roots = invalidatedRoots(invalidate)
        expect(roots).not.toContain(HIERARCHY_QUERY_KEY)
        expect(roots).not.toContain(LEAVES_COUNT_QUERY_KEY)
    })
})

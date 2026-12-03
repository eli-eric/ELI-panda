import { renderHook } from '@testing-library/react'

import { makeSystemDetail } from '@/testutils/factories/systemDetail'

import { useGraphMutationRefresh } from '../useGraphMutationRefresh'

const params = () => ({
    expandedNodes: [
        { uid: 'a', name: 'A', systemLevel: 'KEY_SYSTEMS' },
        { uid: 'gone', name: 'Gone', systemLevel: 'KEY_SYSTEMS' },
    ],
    expandedEdges: [
        { uid: 'e1', source: 'a', target: 'gone', relationship: 'HAS_SUBSYSTEM' },
        { uid: 'e2', source: 'a', target: 'b', relationship: 'IS_COOLED_FROM' },
    ],
    setExpanded: jest.fn(),
    unregisterExpandedScopeUid: jest.fn(),
    handleExpand: jest.fn().mockResolvedValue(undefined),
    refreshGraph: jest.fn().mockResolvedValue(undefined),
    onGraphChanged: jest.fn(),
})

describe('useGraphMutationRefresh', () => {
    it('re-expands the parent so a created child appears', () => {
        const p = params()
        const { result } = renderHook(() => useGraphMutationRefresh(p))

        result.current.handleSystemCreated(makeSystemDetail({ uid: 'new', parentUid: 'a' }))

        expect(p.handleExpand).toHaveBeenCalledWith('a', true)
        expect(p.refreshGraph).not.toHaveBeenCalled()
    })

    it('refreshes the whole graph for a new root system', () => {
        const p = params()
        const { result } = renderHook(() => useGraphMutationRefresh(p))

        result.current.handleSystemCreated(makeSystemDetail({ uid: 'new', parentUid: null }))

        expect(p.refreshGraph).toHaveBeenCalled()
    })

    it('drops a deleted node and its edges from the expansion state and its scope', () => {
        const p = params()
        const { result } = renderHook(() => useGraphMutationRefresh(p))

        result.current.handleSystemDeleted('gone')

        expect(p.unregisterExpandedScopeUid).toHaveBeenCalledWith('gone')
        expect(p.setExpanded).toHaveBeenCalledWith(
            [expect.objectContaining({ uid: 'a' })],
            [expect.objectContaining({ uid: 'e2' })],
        )
        expect(p.onGraphChanged).toHaveBeenCalled()
    })
})

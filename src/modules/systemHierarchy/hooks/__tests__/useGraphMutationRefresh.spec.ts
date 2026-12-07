import { renderHook } from '@testing-library/react'

import { makeSystemDetail } from '@/testutils/factories/systemDetail'

import { useGraphMutationRefresh } from '../useGraphMutationRefresh'

const params = () => ({
    handleExpand: jest.fn().mockResolvedValue(undefined),
    handleNodeDeleted: jest.fn().mockResolvedValue(undefined),
})

describe('useGraphMutationRefresh', () => {
    it('re-expands the parent so a created child appears', () => {
        const p = params()
        const { result } = renderHook(() => useGraphMutationRefresh(p))

        result.current.handleSystemCreated(makeSystemDetail({ uid: 'new', parentUid: 'a' }))

        expect(p.handleExpand).toHaveBeenCalledWith('a', true)
    })

    it('hands a delete to the graph expansion state', () => {
        const p = params()
        const { result } = renderHook(() => useGraphMutationRefresh(p))

        result.current.handleSystemDeleted('gone')

        expect(p.handleNodeDeleted).toHaveBeenCalledWith('gone')
    })
})

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import React from 'react'

import { refreshAfterSystemWrite } from '@/modules/shared/system/system-detail/utils/refreshAfterSystemWrite'
import { makeSystemDetail } from '@/testutils/factories/systemDetail'
import { queryMutate } from '@/utils/fetcher'

import { useSetTreeNodeFlag } from '../useSetTreeNodeFlag'

jest.mock('@/utils/fetcher', () => ({ queryMutate: jest.fn() }))
jest.mock('@/modules/shared/system/system-detail/utils/refreshAfterSystemWrite', () => ({
    refreshAfterSystemWrite: jest.fn(),
}))

const mockQueryMutate = queryMutate as jest.Mock
const mockRefresh = refreshAfterSystemWrite as jest.Mock

const createWrapper = (queryClient: QueryClient) => {
    const Wrapper = ({ children }: { children: React.ReactNode }) =>
        React.createElement(QueryClientProvider, { client: queryClient }, children)
    Wrapper.displayName = 'TestWrapper'
    return Wrapper
}

describe('useSetTreeNodeFlag', () => {
    it('PATCHes the flag and applies the fresh detail as a tree-field write', async () => {
        const detail = makeSystemDetail({ uid: 'sys-1', isTreeNode: true })
        const patchFn = jest.fn().mockResolvedValue({ data: detail })
        mockQueryMutate.mockReturnValue(patchFn)
        const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } })

        const { result } = renderHook(() => useSetTreeNodeFlag(), {
            wrapper: createWrapper(queryClient),
        })
        await result.current.mutateAsync({ uid: 'sys-1', isTreeNode: true })

        expect(mockQueryMutate).toHaveBeenCalledWith('systemDetail', 'patch', { uid: 'sys-1' })
        expect(patchFn).toHaveBeenCalledWith({ isTreeNode: true })
        expect(mockRefresh).toHaveBeenCalledWith(queryClient, detail, ['isTreeNode'])
    })
})

import type { QueryClient } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'

import { confirmSystemEdit } from '@/modules/shared/system/edit-permission'
import { useSystemPatch } from '@/modules/shared/system/system-detail/hooks/mutations/useSystemPatch'
import { getSystemDetailQueryKey } from '@/modules/shared/system/system-detail/hooks/queries/useSystemDetail'
import { makeSystemDetail } from '@/testutils/factories/systemDetail'
import { createTestQueryClient, QueryClientWrapper } from '@/testutils/wrappers/QueryClientWrapper'
import { queryMutate } from '@/utils/fetcher'
import { HIERARCHY_QUERY_KEY, SYSTEM_DETAIL_QUERY_KEY } from '@/utils/query/queryKeys'

import { useSetTreeNodeFlag } from '../useSetTreeNodeFlag'

jest.mock('@/utils/fetcher', () => ({ queryMutate: jest.fn() }))
jest.mock('@/modules/shared/system/edit-permission', () => {
    const actual = jest.requireActual('@/modules/shared/system/edit-permission')
    return { ...actual, confirmSystemEdit: jest.fn() }
})
jest.mock('sonner', () => ({ toast: { promise: jest.fn() } }))
jest.mock('react-intl', () => ({
    useIntl: () => ({ formatMessage: ({ id }: { id: string }) => id }),
}))

const mockQueryMutate = queryMutate as jest.Mock

const UID = 'sys-1'
const T0 = '2026-11-26T10:00:00.000+01:00'
const T1 = '2026-11-26T10:00:01.000+01:00'
const T2 = '2026-11-26T10:00:02.000+01:00'

let queryClient: QueryClient
let sentBodies: Array<Record<string, unknown>>

const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientWrapper client={queryClient}>{children}</QueryClientWrapper>
)

const serveTokens = (...tokens: string[]) => {
    const queue = [...tokens]
    mockQueryMutate.mockImplementation(() => async (body: Record<string, unknown>) => {
        sentBodies.push(body)
        return { data: makeSystemDetail({ uid: UID, lastUpdateTime: queue.shift() ?? null }) }
    })
}

beforeEach(() => {
    jest.clearAllMocks()
    queryClient = createTestQueryClient()
    queryClient.setQueryDefaults([SYSTEM_DETAIL_QUERY_KEY], { gcTime: Infinity })
    sentBodies = []
    ;(confirmSystemEdit as jest.Mock).mockResolvedValue(true)
    queryClient.setQueryData(
        getSystemDetailQueryKey(UID),
        makeSystemDetail({ uid: UID, lastUpdateTime: T0 }),
    )
})

describe('useSetTreeNodeFlag', () => {
    it('PATCHes the flag with the cached token, stores the response and refreshes the tree', async () => {
        serveTokens(T1)
        const invalidate = jest.spyOn(queryClient, 'invalidateQueries')
        const { result } = renderHook(() => useSetTreeNodeFlag(), { wrapper })

        let detail: unknown
        await act(async () => {
            detail = await result.current.setTreeNodeFlag(UID, true)
        })

        expect(mockQueryMutate).toHaveBeenCalledWith('systemDetail', 'patch', { uid: UID })
        expect(sentBodies[0]).toEqual({ isTreeNode: true, lastUpdateTime: T0 })
        expect(detail).toEqual(expect.objectContaining({ lastUpdateTime: T1 }))
        expect(
            queryClient.getQueryData<{ lastUpdateTime: string }>(getSystemDetailQueryKey(UID)),
        ).toEqual(expect.objectContaining({ lastUpdateTime: T1 }))
        expect(invalidate).toHaveBeenCalledWith({ queryKey: [HIERARCHY_QUERY_KEY] })
    })

    it('omits the token while only a navigation seed is cached', async () => {
        serveTokens(T1)
        queryClient.setQueryData(
            getSystemDetailQueryKey(UID),
            makeSystemDetail({ uid: UID, lastUpdateTime: null }),
            { updatedAt: 0 },
        )
        const { result } = renderHook(() => useSystemPatch(UID), { wrapper })
        const flag = renderHook(() => useSetTreeNodeFlag(), { wrapper })

        await act(async () => {
            await flag.result.current.setTreeNodeFlag(UID, false)
        })

        expect(result.current).toBeDefined()
        expect(sentBodies[0]).toEqual({ isTreeNode: false })
    })

    it('queues behind an inline save of the same system and carries its fresh token', async () => {
        serveTokens(T1, T2)
        const patch = renderHook(() => useSystemPatch(UID), { wrapper })
        const flag = renderHook(() => useSetTreeNodeFlag(), { wrapper })

        await act(async () => {
            await Promise.all([
                patch.result.current.patchSystem({ name: 'A' }),
                flag.result.current.setTreeNodeFlag(UID, true),
            ])
        })

        // one ran after the other, the second with the token the first one returned
        expect(sentBodies.map(body => body.lastUpdateTime)).toEqual([T0, T1])
        expect(sentBodies).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ name: 'A' }),
                expect.objectContaining({ isTreeNode: true }),
            ]),
        )
        expect(
            queryClient.getQueryData<{ lastUpdateTime: string }>(getSystemDetailQueryKey(UID)),
        ).toEqual(expect.objectContaining({ lastUpdateTime: T2 }))
    })
})

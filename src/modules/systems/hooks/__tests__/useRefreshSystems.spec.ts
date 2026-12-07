import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import React from 'react'

import type { SystemDetail, SystemsResponse } from '@/types/responses/systems'
import type { QueryFetcherKey } from '@/utils/fetcher'

import { useRefreshSystems } from '../useRefreshSystems'

const fetchMock = jest.fn()

jest.mock('@/core/http/fetchClient', () => ({
    fetchRequest: (...args: unknown[]) => fetchMock(...args),
    fetchRequestDetailed: jest.fn(),
}))

const sys = (uid: string, name = uid, subSystems?: SystemDetail[]): SystemDetail =>
    ({ uid, name, hasSubsystems: true, subSystems }) as SystemDetail

const queryKey: QueryFetcherKey = ['systems', { query: { page: 1 } }]

describe('useRefreshSystems', () => {
    let qc: QueryClient
    const wrapper = ({ children }: { children: React.ReactNode }) =>
        React.createElement(QueryClientProvider, { client: qc }, children)

    beforeEach(() => {
        qc = new QueryClient({
            defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
        })
        fetchMock.mockReset()
        qc.setQueryData<SystemsResponse>(queryKey, {
            totalCount: 2,
            data: [sys('a', 'A old', [sys('a1', 'A1 old')]), sys('b', 'B old')],
        })
        fetchMock.mockImplementation(async (url: string) => {
            if (url.includes('/system/a/subsystems')) return [sys('a1', 'A1 new')]
            if (url.includes('/systems')) {
                return { totalCount: 2, data: [sys('a', 'A new'), sys('b', 'B new')] }
            }
            throw new Error(`unexpected ${url}`)
        })
    })

    it('refetches the list and the lazily loaded subtrees in one cache write', async () => {
        const { result } = renderHook(() => useRefreshSystems(queryKey), { wrapper })

        await act(async () => {
            await result.current.refresh()
        })

        const urls = fetchMock.mock.calls.map(([url]) => url as string)
        expect(urls.some(u => /\/systems(\?|$)/.test(u))).toBe(true)
        expect(urls.some(u => u.endsWith('/system/a/subsystems'))).toBe(true)

        const data = qc.getQueryData<SystemsResponse>(queryKey)?.data
        expect(data?.map(s => s.name)).toEqual(['A new', 'B new'])
        expect(data?.[0].subSystems?.map(s => s.name)).toEqual(['A1 new'])
    })

    it('exposes isRefreshing while fetching', async () => {
        const resolvers: (() => void)[] = []
        const release = () => resolvers.forEach(resolve => resolve())
        fetchMock.mockImplementation(
            (url: string) =>
                new Promise(resolve => {
                    const body = url.includes('/subsystems') ? [] : { totalCount: 0, data: [] }
                    resolvers.push(() => resolve(body))
                }),
        )
        const { result } = renderHook(() => useRefreshSystems(queryKey), { wrapper })

        let pending: Promise<void> = Promise.resolve()
        act(() => {
            pending = result.current.refresh()
        })
        await waitFor(() => expect(result.current.isRefreshing).toBe(true))

        await act(async () => {
            release()
            await pending
        })
        expect(result.current.isRefreshing).toBe(false)
    })

    it('keeps the previous subtree when its refetch fails', async () => {
        fetchMock.mockImplementation(async (url: string) => {
            if (url.includes('/subsystems')) throw new Error('gone')
            return { totalCount: 1, data: [sys('a', 'A new')] }
        })
        const { result } = renderHook(() => useRefreshSystems(queryKey), { wrapper })

        await act(async () => {
            await result.current.refresh()
        })

        const data = qc.getQueryData<SystemsResponse>(queryKey)?.data
        expect(data?.[0].name).toBe('A new')
        expect(data?.[0].subSystems?.map(s => s.name)).toEqual(['A1 old'])
    })

    it('keeps a subtree expanded (loaded) while the refresh was running', async () => {
        fetchMock.mockImplementation(async (url: string) => {
            if (url.includes('/system/a/subsystems')) return [sys('a1', 'A1 new')]
            // user expands "b" while the list request is in flight
            qc.setQueryData<SystemsResponse>(queryKey, prev =>
                prev
                    ? {
                          ...prev,
                          data: prev.data.map(s =>
                              s.uid === 'b' ? { ...s, subSystems: [sys('b1', 'B1')] } : s,
                          ),
                      }
                    : prev,
            )
            return { totalCount: 2, data: [sys('a', 'A new'), sys('b', 'B new')] }
        })
        const { result } = renderHook(() => useRefreshSystems(queryKey), { wrapper })

        await act(async () => {
            await result.current.refresh()
        })

        const data = qc.getQueryData<SystemsResponse>(queryKey)?.data
        expect(data?.[0].subSystems?.map(s => s.name)).toEqual(['A1 new'])
        expect(data?.[1].name).toBe('B new')
        expect(data?.[1].subSystems?.map(s => s.name)).toEqual(['B1'])
    })

    it('does not throw and keeps the old data when the list refetch fails', async () => {
        fetchMock.mockRejectedValue(new Error('down'))
        const { result } = renderHook(() => useRefreshSystems(queryKey), { wrapper })

        await act(async () => {
            await expect(result.current.refresh()).resolves.toBeUndefined()
        })
        expect(qc.getQueryData<SystemsResponse>(queryKey)?.data[0].name).toBe('A old')
    })
})

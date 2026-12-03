import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import React from 'react'
import { toast } from 'sonner'

const fetchMock = jest.fn()

jest.mock('@/core/http/fetchClient', () => ({
    fetchRequestDetailed: (...args: unknown[]) => fetchMock(...args),
    fetchRequest: jest.fn(),
}))

jest.mock('sonner', () => ({ toast: { promise: jest.fn() } }))
jest.mock('react-intl', () => ({
    useIntl: () => ({
        formatMessage: ({ id }: { id: string }, values?: Record<string, string>) =>
            values ? `${id}|${Object.values(values).join('|')}` : id,
    }),
}))

const group = { uid: 'g1', name: 'Pumps' }

type ToastOptions = {
    success: () => string
    error: (error: unknown) => string
}

const lastToastOptions = () =>
    (toast.promise as jest.Mock).mock.calls.at(-1)?.[1] as unknown as ToastOptions

describe('useDeleteSystemTypeGroup', () => {
    let qc: QueryClient
    const wrapper = ({ children }: { children: React.ReactNode }) =>
        React.createElement(QueryClientProvider, { client: qc }, children)

    beforeEach(() => {
        qc = new QueryClient({
            defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
        })
        fetchMock.mockReset()
        ;(toast.promise as jest.Mock).mockClear()
        fetchMock.mockResolvedValue({ data: '', status: 204, statusText: '', headers: {} })
    })

    it('DELETEs /system/system-type-group/{uid}', async () => {
        const { useDeleteSystemTypeGroup } = await import('../useDeleteSystemTypeGroup')
        const { result } = renderHook(() => useDeleteSystemTypeGroup(), { wrapper })

        await act(async () => {
            await result.current.deleteGroup(group)
        })

        const [url, options] = fetchMock.mock.calls[0]
        expect(url).toMatch(/\/system\/system-type-group\/g1$/)
        expect(options.method).toBe('DELETE')
    })

    it('wraps the delete in toast.promise and refreshes the groups on success', async () => {
        const invalidate = jest.spyOn(qc, 'invalidateQueries')
        const onDeleted = jest.fn()
        const { useDeleteSystemTypeGroup } = await import('../useDeleteSystemTypeGroup')
        const { result } = renderHook(() => useDeleteSystemTypeGroup({ onDeleted }), { wrapper })

        await act(async () => {
            await result.current.deleteGroup(group)
        })

        expect(toast.promise).toHaveBeenCalledTimes(1)
        lastToastOptions().success()
        expect(invalidate).toHaveBeenCalledWith({ queryKey: ['system-type-groups'] })
        expect(onDeleted).toHaveBeenCalledWith('g1')
    })

    it('resolves (does not throw) when the delete fails', async () => {
        fetchMock.mockRejectedValue(new Error('boom'))
        const { useDeleteSystemTypeGroup } = await import('../useDeleteSystemTypeGroup')
        const { result } = renderHook(() => useDeleteSystemTypeGroup(), { wrapper })

        await act(async () => {
            await expect(result.current.deleteGroup(group)).resolves.toBeUndefined()
        })
    })

    it('shows the related items from a 409 conflict', async () => {
        const { useDeleteSystemTypeGroup } = await import('../useDeleteSystemTypeGroup')
        const { result } = renderHook(() => useDeleteSystemTypeGroup(), { wrapper })
        await act(async () => {
            await result.current.deleteGroup(group)
        })

        const msg = lastToastOptions().error({
            isAxiosError: true,
            response: {
                status: 409,
                data: {
                    errorMessage: 'Cannot delete this item because it is related to other items',
                    relatedNodes: [{ label: 'SystemType', count: 3 }],
                },
            },
        })
        expect(msg).toContain('Pumps')
        expect(msg).toContain('SystemType (3)')
    })

    it('falls back to the API error message when the 409 body has no related nodes', async () => {
        const { useDeleteSystemTypeGroup } = await import('../useDeleteSystemTypeGroup')
        const { result } = renderHook(() => useDeleteSystemTypeGroup(), { wrapper })
        await act(async () => {
            await result.current.deleteGroup(group)
        })

        const msg = lastToastOptions().error({
            isAxiosError: true,
            response: { status: 409, data: { errorMessage: 'Server says no' } },
        })
        expect(msg).toBe('Server says no')
    })

    it('shows a generic error otherwise', async () => {
        const { useDeleteSystemTypeGroup } = await import('../useDeleteSystemTypeGroup')
        const { result } = renderHook(() => useDeleteSystemTypeGroup(), { wrapper })
        await act(async () => {
            await result.current.deleteGroup(group)
        })

        const msg = lastToastOptions().error({ isAxiosError: true, response: { status: 500 } })
        expect(msg).toContain('Pumps')
        expect(msg).toContain('deleteGroupFailed')
    })
})

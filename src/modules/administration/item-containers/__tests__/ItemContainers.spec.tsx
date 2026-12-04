import { QueryClient } from '@tanstack/react-query'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { toast } from 'sonner'

import { renderWithProviders } from '@/testutils/wrappers/renderWithProviders'

import { ItemContainersContainer } from '../ItemContainers.cont'

const mockFetch = jest.fn()
const mockMutate = jest.fn()

jest.mock('@/utils/fetcher', () => ({
    queryFetcher:
        (endpoint: string) =>
        ({ queryKey }: { queryKey: unknown[] }) =>
            mockFetch(endpoint, queryKey[1]),
    queryMutate: (endpoint: string, method: string) => async (body: unknown) => ({
        data: await mockMutate(endpoint, method, body),
    }),
}))
jest.mock('sonner', () => ({ toast: { promise: jest.fn() } }))

const STOCK = { uid: 'stock', name: 'Main stock', systemCode: 'STK' }

beforeEach(() => {
    jest.clearAllMocks()
    mockFetch.mockImplementation(async (endpoint: string) => {
        if (endpoint === 'facilityDefaultSystems') return { stock: STOCK, trash: null }
        if (endpoint === 'systemsList') {
            return {
                data: [
                    {
                        uid: 'bin',
                        name: 'Big bin',
                        systemCode: 'BIN',
                        systemLevel: 'TECHNOLOGY_UNIT',
                        parentPath: [],
                    },
                    {
                        uid: 'full',
                        name: 'Bin full',
                        systemLevel: 'KEY_SYSTEMS',
                        physicalItem: { uid: 'i', eun: 'E' },
                    },
                    { uid: 'shelf', name: 'Bin shelf', systemLevel: 'KEY_SYSTEMS', parentPath: [] },
                    { uid: 'leaf', name: 'Bin trash', systemLevel: 'TRASH', parentPath: [] },
                ],
                totalCount: 4,
            }
        }
        return null
    })
    mockMutate.mockImplementation(async (_e: string, _m: string, body: unknown) => body)
})

const renderPage = () =>
    renderWithProviders(<ItemContainersContainer />, {
        queryClient: new QueryClient({ defaultOptions: { queries: { retry: false } } }),
    })

describe('Item containers admin', () => {
    it('shows the configured Stock and the missing Trash', async () => {
        renderPage()
        expect(await screen.findByTestId('item-container-STOCK-value')).toHaveTextContent(
            'Main stock',
        )
        expect(screen.getByTestId('item-container-TRASH-empty')).toHaveTextContent(
            /not configured/i,
        )
        expect(screen.getByTestId('item-containers-save')).toBeDisabled()
    })

    it('picks a Trash system (empty systems only) and saves uids', async () => {
        renderPage()
        fireEvent.click(await screen.findByTestId('item-container-TRASH-change'))
        fireEvent.change(screen.getByTestId('item-container-TRASH-picker-search'), {
            target: { value: 'bin' },
        })
        fireEvent.click(await screen.findByTestId('item-container-TRASH-picker-option-bin'))
        expect(screen.queryByTestId('item-container-TRASH-picker-option-full')).toBeNull()
        expect(screen.getByTestId('item-container-TRASH-value')).toHaveTextContent('Big bin')

        fireEvent.click(screen.getByTestId('item-containers-save'))
        await waitFor(() =>
            expect(mockMutate).toHaveBeenCalledWith('facilityDefaultSystems', 'put', {
                stock: { uid: 'stock' },
                trash: { uid: 'bin' },
            }),
        )
        expect(toast.promise).toHaveBeenCalled()
    })

    it('offers only systems whose level can hold the container subsystems', async () => {
        renderPage()
        // Stock subsystems are SUBSYSTEMS_AND_PARTS: KEY_SYSTEMS yes, TECHNOLOGY_UNIT / TRASH no
        fireEvent.click(await screen.findByTestId('item-container-STOCK-change'))
        fireEvent.change(screen.getByTestId('item-container-STOCK-picker-search'), {
            target: { value: 'bin' },
        })
        expect(
            await screen.findByTestId('item-container-STOCK-picker-option-shelf'),
        ).toBeInTheDocument()
        expect(screen.queryByTestId('item-container-STOCK-picker-option-bin')).toBeNull()
        expect(screen.queryByTestId('item-container-STOCK-picker-option-leaf')).toBeNull()
    })

    it('trash accepts any level that allows TRASH children', async () => {
        renderPage()
        fireEvent.click(await screen.findByTestId('item-container-TRASH-change'))
        fireEvent.change(screen.getByTestId('item-container-TRASH-picker-search'), {
            target: { value: 'bin' },
        })
        expect(
            await screen.findByTestId('item-container-TRASH-picker-option-bin'),
        ).toBeInTheDocument()
        expect(screen.getByTestId('item-container-TRASH-picker-option-shelf')).toBeInTheDocument()
        expect(screen.queryByTestId('item-container-TRASH-picker-option-leaf')).toBeNull()
    })

    it('shows the API 400 message when saving fails', async () => {
        renderPage()
        fireEvent.click(await screen.findByTestId('item-container-STOCK-clear'))
        fireEvent.click(screen.getByTestId('item-containers-save'))
        await waitFor(() => expect(toast.promise).toHaveBeenCalled())
        const { error } = (toast.promise as jest.Mock).mock.calls[0][1]
        const apiError = Object.assign(new Error('HTTP 400'), {
            response: { status: 400, data: { message: 'Stock level cannot hold subsystems' } },
        })
        expect(error(apiError)).toBe('Stock level cannot hold subsystems')
    })

    it('clears a container', async () => {
        renderPage()
        fireEvent.click(await screen.findByTestId('item-container-STOCK-clear'))
        expect(screen.getByTestId('item-container-STOCK-empty')).toBeInTheDocument()
        fireEvent.click(screen.getByTestId('item-containers-save'))
        await waitFor(() =>
            expect(mockMutate).toHaveBeenCalledWith('facilityDefaultSystems', 'put', {
                stock: null,
                trash: null,
            }),
        )
    })
})

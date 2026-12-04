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
                    { uid: 'bin', name: 'Big bin', systemCode: 'BIN', parentPath: [] },
                    { uid: 'full', name: 'Bin full', physicalItem: { uid: 'i', eun: 'E' } },
                ],
                totalCount: 2,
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

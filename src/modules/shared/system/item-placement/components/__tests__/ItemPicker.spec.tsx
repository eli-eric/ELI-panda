import { fireEvent, screen, waitFor, within } from '@testing-library/react'

import { renderWithProviders } from '@/testutils/wrappers/renderWithProviders'

import { itemRow, makeQueryClient } from '../../__fixtures__/placement'
import type { PhysicalItemRow } from '../../api/placement.types'
import { ItemPicker } from '../ItemPicker.cont'

type Params = { query?: Record<string, unknown> } | undefined
const mockFetch = jest.fn<Promise<unknown>, [string, Params]>()

jest.mock('@/utils/fetcher', () => ({
    queryFetcher:
        (endpoint: string) =>
        ({ queryKey }: { queryKey: unknown[] }) =>
            mockFetch(endpoint, queryKey[1] as Params),
    queryMutate: jest.fn(),
}))

const SPARE = itemRow({
    uid: 'spare-item',
    eun: 'EUN-SPARE',
    itemUsage: { uid: 'u-spare', name: 'Spare Part' },
    holder: { uid: 'spare-sys', name: 'Spare holder', systemCode: 'SP-1', parentPath: [] },
    inContainer: null,
})
const IN_TRASH = itemRow({ uid: 'trash-item', eun: 'EUN-TRASH', inContainer: 'TRASH' })
const OWN = itemRow({
    uid: 'own-item',
    eun: 'EUN-OWN',
    holder: { uid: 'sys', name: 'This', systemCode: null, parentPath: [] },
    inContainer: null,
})
const UNDELIVERED = itemRow({ uid: 'undelivered', eun: 'EUN-UND', isDelivered: false })

const page = (data: PhysicalItemRow[]) => ({ data, totalCount: data.length })

const setupApi = (spares: PhysicalItemRow[]) => {
    mockFetch.mockImplementation(async (_endpoint, params) => {
        const query = params?.query ?? {}
        if (query.spareFor) return page(spares)
        if (query.container === 'STOCK') return page([itemRow()])
        return page([itemRow(), IN_TRASH, OWN, UNDELIVERED])
    })
}

const lastListQuery = () =>
    mockFetch.mock.calls
        .map(([, params]) => params?.query ?? {})
        .filter(q => q.pageSize === 20)
        .pop()

const renderPicker = (onChange = jest.fn()) =>
    renderWithProviders(<ItemPicker systemUid="sys" value={null} onChange={onChange} />, {
        queryClient: makeQueryClient(),
    })

beforeEach(() => mockFetch.mockReset())

describe('ItemPicker', () => {
    it('opens on the Spares tab with its count when the system has spares', async () => {
        setupApi([SPARE])
        renderPicker()
        expect(await screen.findByText('Spares for this system (1)')).toBeInTheDocument()
        expect(screen.getByTestId('item-picker-tab-SPARES')).toHaveAttribute(
            'aria-selected',
            'true',
        )
        expect(await screen.findByText('EUN-SPARE')).toBeInTheDocument()
        expect(lastListQuery()).toMatchObject({ spareFor: 'sys', page: 1 })
    })

    it('falls back to the Stock tab without spares', async () => {
        setupApi([])
        renderPicker()
        await waitFor(() =>
            expect(screen.getByTestId('item-picker-tab-STOCK')).toHaveAttribute(
                'aria-selected',
                'true',
            ),
        )
        await waitFor(() => expect(lastListQuery()).toMatchObject({ container: 'STOCK' }))
    })

    it('shows where each item is now, marks Trash only in the All tab and disables own item', async () => {
        setupApi([])
        renderPicker()
        fireEvent.click(await screen.findByTestId('item-picker-tab-ALL'))
        const trashRow = await screen.findByTestId('item-picker-option-trash-item')
        expect(within(trashRow).getByTestId('container-badge-TRASH')).toHaveTextContent('in Trash')
        expect(screen.getByTestId('holder-own-item')).toHaveTextContent('This')
        expect(screen.getByTestId('item-picker-option-own-item')).toBeDisabled()
        expect(screen.getByTestId('undelivered-undelivered')).toBeInTheDocument()
        expect(lastListQuery()).toMatchObject({ container: null, spareFor: null })
    })

    it('hides undelivered items until the toggle is on, and searches on the server', async () => {
        setupApi([])
        renderPicker()
        await waitFor(() => expect(lastListQuery()).toMatchObject({ includeUndelivered: null }))
        fireEvent.click(screen.getByTestId('item-picker-undelivered'))
        await waitFor(() => expect(lastListQuery()).toMatchObject({ includeUndelivered: true }))
        fireEvent.change(screen.getByTestId('item-picker-search'), { target: { value: 'EUN-1' } })
        await waitFor(() => expect(lastListQuery()).toMatchObject({ search: 'EUN-1' }))
    })

    it('selects an item', async () => {
        setupApi([SPARE])
        const onChange = jest.fn()
        renderPicker(onChange)
        fireEvent.click(await screen.findByTestId('item-picker-option-spare-item'))
        expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ uid: 'spare-item' }))
    })
})

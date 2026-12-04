import { screen } from '@testing-library/react'

import { renderWithProviders } from '@/testutils/wrappers/renderWithProviders'

import { SystemHistoryFeed } from '../SystemHistoryFeed.comp'

const mockFetch = jest.fn()
jest.mock('@/utils/fetcher', () => ({
    queryFetcher:
        () =>
        (...args: unknown[]) =>
            mockFetch(...args),
    queryMutate: jest.fn(),
}))
import type { ChangeValue, HistoryResponse } from '../types'
import { HISTORY_TYPE } from '../types'

const entry = (overrides: Partial<HistoryResponse>): HistoryResponse => ({
    uid: 'h-1',
    changedAt: '2026-11-26T10:00:00.000+01:00',
    changedBy: 'Lovelace Ada',
    historyType: HISTORY_TYPE.GENERAL,
    action: 'UPDATE',
    detail: { systemUid: '', systemName: '', direction: 'IN' },
    ...overrides,
})

describe('SystemHistoryFeed', () => {
    it('flags changes made outside responsibility', () => {
        renderWithProviders(
            <SystemHistoryFeed history={[entry({ outsideResponsibility: true, changes: [] })]} />,
        )
        expect(screen.getByTestId('history-outside-responsibility')).toBeInTheDocument()
    })

    it('renders full-list (codebookList) changes as comma-separated names', () => {
        renderWithProviders(
            <SystemHistoryFeed
                history={[
                    entry({
                        changes: [
                            {
                                field: 'operators',
                                type: 'codebookList',
                                oldValue: [{ uid: 'e-1', name: 'Ada' }],
                                newValue: [
                                    { uid: 'e-1', name: 'Ada' },
                                    { uid: 'e-2', name: 'Grace' },
                                ],
                            },
                        ],
                    }),
                ]}
            />,
        )
        expect(screen.getByText('Ada, Grace')).toBeInTheDocument()
        expect(screen.queryByTestId('history-outside-responsibility')).not.toBeInTheDocument()
    })

    it('renders an added relationship with the other system name', () => {
        renderWithProviders(
            <SystemHistoryFeed
                history={[
                    entry({
                        changes: [
                            {
                                field: 'IS_POWERED_FROM',
                                type: 'relationship',
                                oldValue: null,
                                newValue: {
                                    uid: 's-2',
                                    name: 'Power Supply',
                                    direction: 'outbound',
                                },
                            },
                        ],
                    }),
                ]}
            />,
        )
        expect(screen.getByText('Power Supply')).toBeInTheDocument()
    })

    it('renders a create audit as "created" with the initial values set, not changed', () => {
        renderWithProviders(
            <SystemHistoryFeed
                history={[
                    entry({
                        action: 'INSERT',
                        changes: [
                            { field: 'name', type: 'string', oldValue: '', newValue: 'Pump' },
                            {
                                field: 'location',
                                type: 'codebook',
                                oldValue: null,
                                newValue: { uid: 'l-1', name: 'Hall A' },
                            },
                        ],
                    }),
                ]}
            />,
        )
        expect(screen.getByTestId('history-created')).toBeInTheDocument()
        expect(screen.getByText(/created this system/i)).toBeInTheDocument()
        expect(screen.queryByText(/changed/i)).not.toBeInTheDocument()
        expect(screen.getByText('Pump')).toBeInTheDocument()
        expect(screen.getByText('Hall A')).toBeInTheDocument()
    })

    it('renders a create audit without field changes (legacy INSERT)', () => {
        renderWithProviders(<SystemHistoryFeed history={[entry({ action: 'INSERT' })]} />)
        expect(screen.getByTestId('history-created')).toBeInTheDocument()
    })

    it('renders a placement as "moved in from" with a link to the counterpart system', () => {
        renderWithProviders(
            <SystemHistoryFeed
                history={[
                    entry({
                        changes: [
                            {
                                field: 'physicalItem',
                                type: 'codebook',
                                oldValue: null,
                                newValue: {
                                    uid: 'i-1',
                                    eun: 'EUN-1',
                                    catalogueName: 'Turbo pump',
                                } as unknown as ChangeValue,
                                counterpart: { uid: 's-a', name: 'System A', systemCode: 'A' },
                            },
                        ],
                    }),
                ]}
            />,
        )
        const line = screen.getByTestId('history-placement')
        expect(line).toHaveTextContent('Item EUN-1 (Turbo pump) moved in from System A (A)')
        expect(screen.getByRole('link', { name: 'System A (A)' })).toHaveAttribute(
            'href',
            expect.stringContaining('s-a'),
        )
        // shown as an item move, whatever type the API gave the entry
        expect(screen.getByText('Item Moves')).toBeInTheDocument()
    })

    it('labels a placement item without EUN / catalogue by serial number and name', () => {
        renderWithProviders(
            <SystemHistoryFeed
                history={[
                    entry({
                        changes: [
                            {
                                field: 'physicalItem',
                                type: 'codebook',
                                oldValue: null,
                                newValue: {
                                    uid: 'i-legacy',
                                    eun: null,
                                    catalogueName: null,
                                    name: 'Low cabinet shelf',
                                    serialNumber: 'SN80',
                                } as unknown as ChangeValue,
                                counterpart: { uid: 's-a', name: 'System A', systemCode: null },
                            },
                        ],
                    }),
                ]}
            />,
        )
        expect(screen.getByTestId('history-placement')).toHaveTextContent(
            'Item S/N SN80 (Low cabinet shelf) moved in from System A',
        )
    })

    it('renders a placement as "moved out to"', () => {
        renderWithProviders(
            <SystemHistoryFeed
                history={[
                    entry({
                        changes: [
                            {
                                field: 'physicalItem',
                                type: 'codebook',
                                oldValue: {
                                    uid: 'i-1',
                                    eun: 'EUN-1',
                                    catalogueName: 'Turbo pump',
                                } as unknown as ChangeValue,
                                newValue: null,
                                counterpart: { uid: 'stock', name: 'Stock', systemCode: null },
                            },
                        ],
                    }),
                ]}
            />,
        )
        expect(screen.getByTestId('history-placement')).toHaveTextContent(
            'Item EUN-1 (Turbo pump) moved out to Stock',
        )
    })

    it('a per-item Stock subsystem counterpart reads "Stock" and links the configured container', async () => {
        mockFetch.mockResolvedValue({
            stock: { uid: 'stock-root', name: 'Main stock', systemCode: 'STK' },
            trash: null,
        })
        renderWithProviders(
            <SystemHistoryFeed
                history={[
                    entry({
                        changes: [
                            {
                                field: 'physicalItem',
                                type: 'physicalItem',
                                oldValue: {
                                    uid: 'i-1',
                                    eun: 'EUN-1',
                                    catalogueName: 'Turbo pump',
                                    counterpart: {
                                        uid: 'stock-sub',
                                        name: 'Turbo pump EUN-1',
                                        systemCode: null,
                                        container: 'STOCK',
                                    },
                                } as unknown as ChangeValue,
                                newValue: null,
                            },
                        ],
                    }),
                ]}
            />,
        )
        const link = await screen.findByRole('link', { name: 'Stock' })
        expect(link).toHaveAttribute('href', expect.stringContaining('stock-root'))
        expect(screen.getByTestId('history-placement')).toHaveTextContent('moved out to Stock')
        expect(screen.queryByText('Turbo pump EUN-1')).not.toBeInTheDocument()
    })
})

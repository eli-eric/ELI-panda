import { fireEvent, screen } from '@testing-library/react'

import type { ChangeValue, HistoryResponse } from '@/modules/shared/system/system-detail'
import { HISTORY_TYPE } from '@/modules/shared/system/system-detail'
import { renderWithProviders } from '@/testutils/wrappers/renderWithProviders'

import { HistoryTabContainer } from '../HistoryTab.cont'

let mockHistory: HistoryResponse[] = []
jest.mock('@/modules/shared/system/system-detail', () => ({
    ...jest.requireActual('@/modules/shared/system/system-detail'),
    useSystemHistory: () => ({ data: mockHistory, isLoading: false, isError: false, error: null }),
}))

const entry = (uid: string, overrides: Partial<HistoryResponse>): HistoryResponse => ({
    uid,
    changedAt: '2026-12-04T10:00:00.000+01:00',
    changedBy: 'Ada',
    historyType: HISTORY_TYPE.GENERAL,
    action: 'UPDATE',
    detail: { systemUid: '', systemName: '', direction: 'IN' },
    ...overrides,
})

beforeEach(() => {
    mockHistory = [
        entry('rename', {
            changes: [{ field: 'name', type: 'string', oldValue: 'Old', newValue: 'New' }],
        }),
        entry('placement', {
            changes: [
                {
                    field: 'physicalItem',
                    type: 'codebook',
                    oldValue: null,
                    newValue: {
                        uid: 'i-1',
                        eun: 'EUN-1',
                        catalogueName: 'Pump',
                    } as unknown as ChangeValue,
                    counterpart: { uid: 's-a', name: 'System A', systemCode: null },
                },
            ],
        }),
    ]
})

describe('HistoryTab — Item moves filter', () => {
    it('shows placement audits under "Item Moves" and not under "General"', () => {
        renderWithProviders(<HistoryTabContainer system={{ uid: 'sys' }} />)
        expect(screen.getByTestId('history-placement')).toBeInTheDocument()
        expect(screen.getByText(/changed/)).toBeInTheDocument()

        fireEvent.click(screen.getByLabelText('Item Moves'))
        expect(screen.getByTestId('history-placement')).toBeInTheDocument()
        expect(screen.queryByText(/changed/)).not.toBeInTheDocument()

        fireEvent.click(screen.getByLabelText('General'))
        expect(screen.queryByTestId('history-placement')).not.toBeInTheDocument()
        expect(screen.getByText(/changed/)).toBeInTheDocument()
    })
})

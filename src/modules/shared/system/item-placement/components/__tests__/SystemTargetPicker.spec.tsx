import { fireEvent, screen } from '@testing-library/react'

import { renderWithProviders } from '@/testutils/wrappers/renderWithProviders'

import { makeQueryClient } from '../../__fixtures__/placement'
import type { TargetRules } from '../../utils/placementPredicates'
import { SystemTargetPicker } from '../SystemTargetPicker.cont'

const mockFetch = jest.fn()

jest.mock('@/utils/fetcher', () => ({
    queryFetcher:
        (endpoint: string) =>
        ({ queryKey }: { queryKey: unknown[] }) =>
            mockFetch(endpoint, queryKey[1]),
    queryMutate: jest.fn(),
}))

const row = (uid: string, parentPath: string[] = [], eun?: string) => ({
    uid,
    name: `System ${uid}`,
    systemCode: `C-${uid}`,
    systemLevel: 'SUBSYSTEMS_AND_PARTS',
    parentPath: parentPath.map(p => ({ uid: p, name: p })),
    physicalItem: eun ? { uid: `item-${uid}`, eun } : undefined,
})

beforeEach(() => {
    mockFetch.mockReset()
    mockFetch.mockResolvedValue({
        data: [
            row('self'),
            { ...row('a', ['root']), subSystems: [row('child', ['root', 'self'])] },
            row('occupied', ['root'], 'EUN-9'),
            row('stock'),
        ],
        totalCount: 4,
    })
})

const RULES: TargetRules = { selfUid: 'self', containerUids: ['stock'], allowOccupied: true }

const renderPicker = (rules: TargetRules = RULES, onChange = jest.fn()) =>
    renderWithProviders(
        <SystemTargetPicker value={null} onChange={onChange} rules={rules} testId="picker" />,
        { queryClient: makeQueryClient() },
    )

describe('SystemTargetPicker', () => {
    it('asks for a search term before querying', () => {
        renderPicker()
        fireEvent.change(screen.getByTestId('picker-search'), { target: { value: 'p' } })
        expect(screen.getByText(/at least 2 characters/i)).toBeInTheDocument()
        expect(mockFetch).not.toHaveBeenCalled()
    })

    it('lists valid targets only and marks occupied systems', async () => {
        renderPicker()
        fireEvent.change(screen.getByTestId('picker-search'), { target: { value: 'pump' } })
        expect(await screen.findByTestId('picker-option-a')).toBeInTheDocument()
        expect(mockFetch).toHaveBeenCalledWith(
            'systemsList',
            expect.objectContaining({ query: expect.objectContaining({ search: 'pump' }) }),
        )
        expect(screen.queryByTestId('picker-option-self')).not.toBeInTheDocument()
        expect(screen.queryByTestId('picker-option-child')).not.toBeInTheDocument()
        expect(screen.queryByTestId('picker-option-stock')).not.toBeInTheDocument()
        expect(screen.getByTestId('occupied-occupied')).toHaveTextContent('EUN-9')
    })

    it('hides occupied systems when only empty ones are valid', async () => {
        renderPicker({ ...RULES, allowOccupied: false })
        fireEvent.change(screen.getByTestId('picker-search'), { target: { value: 'pump' } })
        expect(await screen.findByTestId('picker-option-a')).toBeInTheDocument()
        expect(screen.queryByTestId('picker-option-occupied')).not.toBeInTheDocument()
    })

    it('returns the picked system with its item', async () => {
        const onChange = jest.fn()
        renderPicker(RULES, onChange)
        fireEvent.change(screen.getByTestId('picker-search'), { target: { value: 'pump' } })
        fireEvent.click(await screen.findByTestId('picker-option-occupied'))
        expect(onChange).toHaveBeenCalledWith(
            expect.objectContaining({
                uid: 'occupied',
                systemCode: 'C-occupied',
                item: expect.objectContaining({ uid: 'item-occupied', eun: 'EUN-9' }),
            }),
        )
    })
})

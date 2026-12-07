import { screen } from '@testing-library/react'

import { renderWithProviders } from '@/testutils/wrappers/renderWithProviders'

import type { SpareRelation, SystemSpareParts } from '../../types'
import { SpareRelationsSection } from '../SpareRelationsSection.cont'

let mockData: SystemSpareParts
jest.mock('../../hooks/queries/useSystemSpareParts', () => ({
    useSystemSpareParts: () => ({ data: mockData, isLoading: false, error: null, refetch: jest.fn() }),
}))

jest.mock('@/hooks/usePermission', () => ({
    __esModule: true,
    usePermission: () => true,
    default: () => true,
}))

jest.mock('../SparePartActions.comp', () => ({ SparePartActions: () => null }))
jest.mock(
    '@/modules/shared/system/use-spare/components/spare-relationship-delete-button.comp',
    () => ({ SpareRelationshipDeleteButton: () => null }),
)
jest.mock('@/modules/systems/components/table/cells/IconCell', () => ({ IconCell: () => null }))

const relation = (uid: string, overrides: Partial<SpareRelation['system']> = {}): SpareRelation => ({
    coverage: 1,
    system: {
        uid,
        name: `System ${uid}`,
        systemCode: `CODE-${uid}`,
        systemLevel: null,
        parentPath: [],
        location: { uid: 'loc-1', name: 'Hall E1', code: 'E1' },
        physicalItem: {
            uid: `pi-${uid}`,
            eun: null,
            itemUsage: null,
            catalogueItem: { uid: 'ci-1', catalogueNumber: `PN-${uid}` },
        },
        ...overrides,
    },
})

const setSpareFor = (spareFor: SpareRelation[]) => {
    mockData = {
        minimalSpareParstCount: null,
        sparePartsCoverageSum: null,
        sp_coverage: null,
        spareParts: [],
        spareFor,
    }
}

describe('SpareRelationsSection — spareFor', () => {
    it('shows system code, location and part number of each system', () => {
        setSpareFor([relation('a')])
        renderWithProviders(<SpareRelationsSection systemUid="s1" mode="spareFor" />)
        expect(screen.getByText('CODE-a')).toBeInTheDocument()
        expect(screen.getByText('Hall E1')).toBeInTheDocument()
        expect(screen.getByText('PN-a')).toBeInTheDocument()
    })

    it('marks systems with coverage below 1 in red', () => {
        setSpareFor([relation('low', { sp_coverage: 0.5 }), relation('ok', { sp_coverage: 1 })])
        renderWithProviders(<SpareRelationsSection systemUid="s1" mode="spareFor" />)
        expect(screen.getByText('System low')).toHaveClass('text-destructive')
        expect(screen.getByText('System ok')).not.toHaveClass('text-destructive')
    })

    it('leaves systems without coverage data unmarked (older API)', () => {
        setSpareFor([relation('legacy')])
        renderWithProviders(<SpareRelationsSection systemUid="s1" mode="spareFor" />)
        expect(screen.getByText('System legacy')).not.toHaveClass('text-destructive')
    })
})

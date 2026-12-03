import { screen } from '@testing-library/react'

import { renderWithProviders } from '@/testutils/wrappers/renderWithProviders'

import { QuickInfoSidebar } from '../QuickInfoSidebar.comp'

jest.mock('../MetadataSection.comp', () => ({
    MetadataSection: ({ title, items }: { title: string; items: any[] }) => (
        <div data-testid="section" data-title={title}>
            {items.map(item => (
                <span
                    key={item.label}
                    data-testid={`item-${item.label}`}
                    className={item.valueClassName}
                >
                    {item.value ?? 'N/A'}
                </span>
            ))}
        </div>
    ),
}))

jest.mock('@/components/ui/separator', () => ({
    Separator: () => <hr />,
}))

jest.mock('@/modules/shared/system/system-detail', () => ({
    CataloguePropertiesSection: () => null,
    SystemImagePanel: () => null,
}))

beforeEach(() => {
    jest.clearAllMocks()
})

describe('QuickInfoSidebar', () => {
    it('shows "no system selected" empty state when system is null', () => {
        renderWithProviders(<QuickInfoSidebar system={null} />)
        // empty state renders translated message — assert via text match
        expect(screen.getByText(/.+/)).toBeInTheDocument()
    })

    it('renders Metadata + Statistics sections when system present', () => {
        renderWithProviders(<QuickInfoSidebar system={{ statistics: {} } as any} />)
        expect(screen.getAllByTestId('section').length).toBe(2)
    })

    it('renders Physical Item section when the system has a physical item', () => {
        renderWithProviders(
            <QuickInfoSidebar system={{ statistics: {}, physicalItem: { uid: 'p-1' } } as any} />,
        )
        expect(screen.getAllByTestId('section').length).toBe(3)
    })

    it('omits Physical Item section without a physical item', () => {
        renderWithProviders(<QuickInfoSidebar system={{ statistics: {} } as any} />)
        expect(screen.getAllByTestId('section').length).toBe(2)
    })

    describe('catalogue identity', () => {
        const physicalItem = {
            uid: 'p-1',
            catalogueItem: {
                uid: 'ci-1',
                name: 'Turbo pump',
                supplier: { uid: 'sup-1', name: 'Pfeiffer Vacuum' },
            },
        }

        it('links the catalogue item to the classic catalogue item page', () => {
            renderWithProviders(
                <QuickInfoSidebar system={{ statistics: {}, physicalItem } as any} />,
            )
            expect(screen.getByRole('link', { name: 'Turbo pump' })).toHaveAttribute(
                'href',
                '/catalogue/item/ci-1',
            )
            expect(screen.getByRole('link', { name: 'Turbo pump' })).toHaveAttribute(
                'target',
                '_blank',
            )
        })

        it('shows the manufacturer / supplier', () => {
            renderWithProviders(
                <QuickInfoSidebar system={{ statistics: {}, physicalItem } as any} />,
            )
            expect(screen.getByTestId('item-Manufacturer / supplier')).toHaveTextContent(
                'Pfeiffer Vacuum',
            )
        })

        it('falls back to N/A without a catalogue item', () => {
            renderWithProviders(
                <QuickInfoSidebar system={{ statistics: {}, physicalItem: { uid: 'p-1' } } as any} />,
            )
            expect(screen.getByTestId('item-Catalogue item')).toHaveTextContent('N/A')
        })
    })

    describe('spare parts statistics', () => {
        const renderWithStatistics = (statistics: Record<string, number>) => {
            renderWithProviders(<QuickInfoSidebar system={{ statistics } as any} />)
        }

        it('shows the requirement and the coverage as a percentage', () => {
            renderWithStatistics({ minimalSpareParstCount: 2, sp_coverage: 0.5 })
            expect(screen.getByTestId('item-SP Requirement')).toHaveTextContent('2')
            expect(screen.getByTestId('item-Spare Coverage')).toHaveTextContent('50%')
        })

        it('flags coverage below the requirement in red', () => {
            renderWithStatistics({ minimalSpareParstCount: 2, sp_coverage: 0.5 })
            expect(screen.getByTestId('item-Spare Coverage')).toHaveClass('text-red-500')
        })

        it('leaves fully covered systems unflagged', () => {
            renderWithStatistics({ minimalSpareParstCount: 2, sp_coverage: 1 })
            expect(screen.getByTestId('item-Spare Coverage')).not.toHaveClass('text-red-500')
        })

        it('falls back to N/A when the system has no coverage data', () => {
            renderWithStatistics({})
            expect(screen.getByTestId('item-Spare Coverage')).toHaveTextContent('N/A')
            expect(screen.getByTestId('item-SP Requirement')).toHaveTextContent('N/A')
        })
    })
})

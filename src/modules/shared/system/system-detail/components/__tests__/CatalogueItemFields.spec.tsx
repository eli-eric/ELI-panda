import { screen } from '@testing-library/react'

import { renderWithProviders } from '@/testutils/wrappers/renderWithProviders'

import type { SystemDetailCatalogueItem } from '../../types'
import { CatalogueItemFields } from '../CatalogueItemFields.comp'

const catalogueItem: SystemDetailCatalogueItem = {
    uid: 'ci-1',
    name: 'Turbo pump HiPace 80',
    catalogueNumber: 'PM-P03-940',
    description: 'Turbomolecular pump, DN 63 ISO-K',
    category: null,
    supplier: { uid: 'sup-1', name: 'Pfeiffer Vacuum' },
}

describe('CatalogueItemFields', () => {
    it('links the catalogue item name to the classic catalogue item page', () => {
        renderWithProviders(<CatalogueItemFields catalogueItem={catalogueItem} />)
        expect(screen.getByRole('link', { name: /turbo pump hipace 80/i })).toHaveAttribute(
            'href',
            '/catalogue/item/ci-1',
        )
        expect(screen.getByRole('link', { name: /turbo pump hipace 80/i })).toHaveAttribute(
            'target',
            '_blank',
        )
    })

    it('shows part number, supplier and catalogue description', () => {
        renderWithProviders(<CatalogueItemFields catalogueItem={catalogueItem} />)
        expect(screen.getByText('PM-P03-940')).toBeInTheDocument()
        expect(screen.getByText('Pfeiffer Vacuum')).toBeInTheDocument()
        expect(screen.getByText('Turbomolecular pump, DN 63 ISO-K')).toBeInTheDocument()
    })

    it('omits the description row when the API does not send it', () => {
        renderWithProviders(
            <CatalogueItemFields catalogueItem={{ ...catalogueItem, description: undefined }} />,
        )
        expect(screen.queryByText(/catalogue description/i)).not.toBeInTheDocument()
    })

    it('renders placeholders without a catalogue item', () => {
        renderWithProviders(<CatalogueItemFields catalogueItem={null} />)
        expect(screen.queryByRole('link')).not.toBeInTheDocument()
        expect(screen.getAllByText(/none entered/i).length).toBeGreaterThan(0)
    })
})

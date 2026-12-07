import { screen } from '@testing-library/react'

import { renderWithProviders } from '@/testutils/wrappers/renderWithProviders'

import { PropertyRow } from '../PropertyRow.comp'

describe.each(['tab', 'sidebar'] as const)('PropertyRow (%s)', variant => {
    it('highlights an overridden value and strikes through the catalogue original', () => {
        renderWithProviders(
            <PropertyRow name="AOI" value="45.0" unit="Deg" original="10" variant={variant} />,
        )

        expect(screen.getByTestId('property-row-AOI')).toHaveAttribute('data-overridden', 'true')
        expect(screen.getByText('45.0 (Deg)')).toHaveClass('text-destructive')
        expect(screen.getByText('was 10 (Deg)')).toHaveClass('line-through')
    })

    it('shows "was empty" when the catalogue original is blank', () => {
        renderWithProviders(
            <PropertyRow name="LIDT" value=">=350" original=" " variant={variant} />,
        )

        expect(screen.getByText('was empty')).toHaveClass('line-through')
    })

    it('renders a plain row without a marker when not overridden', () => {
        renderWithProviders(
            <PropertyRow name="Thickness" value="75" unit="mm" original={null} variant={variant} />,
        )

        expect(screen.getByTestId('property-row-Thickness')).toHaveAttribute(
            'data-overridden',
            'false',
        )
        expect(screen.getByText('75 (mm)')).not.toHaveClass('text-destructive')
        expect(screen.queryByText(/was /)).not.toBeInTheDocument()
    })
})

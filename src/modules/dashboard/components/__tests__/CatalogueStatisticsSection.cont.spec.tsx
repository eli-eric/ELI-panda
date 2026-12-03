import { fireEvent, render, screen } from '@testing-library/react'
import { IntlProvider } from 'react-intl'

import { messages } from '@/i18n/src/messages'

import { useDashboardLayoutStore } from '../../store/useDashboardLayoutStore'
import { CatalogueStatisticsSection } from '../CatalogueStatisticsSection.cont'

jest.mock('@/modules/catalogueItem/components/statistics/CatalogueStatistics.cont', () => ({
    CatalogueStatisticsContainer: () => <div data-testid="catalogue-statistics-stub" />,
}))

const renderSection = () =>
    render(
        <IntlProvider locale="en" messages={messages.en}>
            <CatalogueStatisticsSection />
        </IntlProvider>,
    )

describe('CatalogueStatisticsSection', () => {
    beforeEach(() => {
        localStorage.clear()
        useDashboardLayoutStore.setState({ isStatisticsOpen: false })
    })

    it('is collapsed by default and does not mount (fetch) the statistics', () => {
        renderSection()

        expect(screen.getByText('Catalogue statistics')).toBeInTheDocument()
        expect(screen.queryByTestId('catalogue-statistics-stub')).not.toBeInTheDocument()
    })

    it('expands on click and remembers the open state', () => {
        renderSection()

        fireEvent.click(screen.getByTestId('catalogue-statistics-toggle'))

        expect(screen.getByTestId('catalogue-statistics-stub')).toBeInTheDocument()
        const persisted = JSON.parse(localStorage.getItem('dashboard-layout') ?? '{}')
        expect(persisted.state.isStatisticsOpen).toBe(true)
    })

    it('starts open when it was left open', () => {
        useDashboardLayoutStore.setState({ isStatisticsOpen: true })
        renderSection()

        expect(screen.getByTestId('catalogue-statistics-stub')).toBeInTheDocument()
    })
})

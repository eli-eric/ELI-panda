import { fireEvent, screen } from '@testing-library/react'

import { renderWithProviders } from '@/testutils/wrappers/renderWithProviders'

import { GraphToolbar } from '../GraphToolbar.comp'

const filters = { search: '', systemLevels: [], systemType: null, relationshipTypes: [] }

const renderToolbar = (props: Partial<React.ComponentProps<typeof GraphToolbar>> = {}) =>
    renderWithProviders(
        <GraphToolbar
            filters={filters as never}
            onSearchChange={jest.fn()}
            onToggleSystemLevel={jest.fn()}
            onSystemTypeChange={jest.fn()}
            onToggleRelationshipType={jest.fn()}
            onResetFilters={jest.fn()}
            systemTypes={[]}
            systemLevels={[]}
            {...props}
        />,
    )

describe('GraphToolbar refresh', () => {
    it('refetches the graph on click', () => {
        const onRefresh = jest.fn()
        renderToolbar({ onRefresh })

        fireEvent.click(screen.getByRole('button', { name: 'Refresh graph' }))

        expect(onRefresh).toHaveBeenCalled()
    })

    it('is disabled while the graph refreshes', () => {
        renderToolbar({ onRefresh: jest.fn(), isRefreshing: true })
        expect(screen.getByTestId('graph-refresh')).toBeDisabled()
    })

    it('is absent without a handler', () => {
        renderToolbar()
        expect(screen.queryByTestId('graph-refresh')).not.toBeInTheDocument()
    })
})

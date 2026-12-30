import { render, screen } from '@testing-library/react'
import React from 'react'
import { IntlProvider } from 'react-intl'

import { makeSystemDetail } from '@/testutils/factories/systemDetail'

import { SystemDetailHeader } from '../SystemDetailHeader.comp'

jest.mock('@/modules/shared/system/system-detail', () => ({
    SystemBreadcrumbs: () => <div data-testid="breadcrumbs-stub" />,
}))
jest.mock('../ActionsDropdown.comp', () => ({
    ActionsDropdown: () => <div data-testid="actions-stub" />,
}))

const messages: Record<string, string> = {
    'systemHierarchy.detail.backToLeaves': 'Back to list',
    'systemHierarchy.detail.updating': 'Updating…',
    'itemPlacement.container.STOCK': 'Stock',
}

const system = makeSystemDetail({ uid: 'sys-1', name: 'Test System', systemCode: 'S-1' })

const renderHeader = (isRefreshing?: boolean, shown = system) =>
    render(
        <IntlProvider locale="en" messages={messages}>
            <SystemDetailHeader
                system={shown}
                onBack={jest.fn()}
                onSelectAncestor={jest.fn()}
                isRefreshing={isRefreshing}
            />
        </IntlProvider>,
    )

describe('SystemDetailHeader', () => {
    it('shows the refreshing spinner while a navigation refetch is in flight', () => {
        renderHeader(true)
        expect(screen.getByTestId('system-hierarchy-detail-refreshing')).toBeInTheDocument()
    })

    it('hides the spinner when not refreshing', () => {
        renderHeader(false)
        expect(screen.queryByTestId('system-hierarchy-detail-refreshing')).not.toBeInTheDocument()
    })

    it('hides the spinner by default (prop omitted)', () => {
        renderHeader()
        expect(screen.queryByTestId('system-hierarchy-detail-refreshing')).not.toBeInTheDocument()
    })

    it('shows the Stock badge on a container system', () => {
        renderHeader(false, { ...system, isContainer: 'STOCK' })
        expect(screen.getByTestId('container-badge-STOCK')).toHaveTextContent('Stock')
    })

    it('shows no container badge on a regular system', () => {
        renderHeader(false)
        expect(screen.queryByTestId('container-badge-STOCK')).not.toBeInTheDocument()
    })
})

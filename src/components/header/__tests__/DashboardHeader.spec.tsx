import { render, screen } from '@testing-library/react'
import { IntlProvider } from 'react-intl'

import { messages } from '@/i18n/src/messages'

import { DashboardHeader } from '../DashboardHeader'

jest.mock('@/components/ui/sidebar', () => ({ SidebarTrigger: () => <button /> }))
jest.mock('@/modules/shared/globalSearch', () => ({
    ...jest.requireActual('@/modules/shared/globalSearch/hooks/useGlobalSearchShortcut'),
    useOpenGlobalSearch: () => jest.fn(),
}))

const renderHeader = (showSearch: boolean) =>
    render(
        <IntlProvider locale="en" messages={messages.en}>
            <DashboardHeader showSearch={showSearch} />
        </IntlProvider>,
    )

describe('DashboardHeader', () => {
    it('shows the global search shortcut next to the search', () => {
        renderHeader(true)

        const trigger = screen.getByTestId('global-search-trigger')
        expect(screen.getByTestId('global-search-shortcut')).toHaveTextContent('Ctrl+K')
        expect(trigger).toHaveAttribute('title', 'Press Ctrl+K to open global search')
    })

    it('hides the search when not requested', () => {
        renderHeader(false)

        expect(screen.queryByTestId('global-search-trigger')).not.toBeInTheDocument()
    })
})

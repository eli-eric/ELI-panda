import { render, screen } from '@testing-library/react'
import { IntlProvider } from 'react-intl'

import { SidebarProvider } from '@/components/ui/sidebar'
import { messages } from '@/i18n/src/messages'

import { BREADCRUMB, NAV } from '../__fixtures__/helpNav.fixtures'
import { HelpPage } from '../HelpPage.comp'

const renderPage = () =>
    render(
        <IntlProvider locale="en" messages={messages.en}>
            <SidebarProvider>
                <HelpPage
                    docPath="systemsMoving/workflows/moving-a-system.md"
                    docPaths={['systemsMoving/README.md']}
                    markdown={'# Moving a system\n\nSee [the module](../README.md).'}
                    nav={NAV}
                    breadcrumb={BREADCRUMB}
                />
            </SidebarProvider>
        </IntlProvider>,
    )

describe('HelpPage', () => {
    it('renders breadcrumb, navigation (desktop + mobile) and the markdown body', () => {
        renderPage()

        expect(screen.getByTestId('help-breadcrumb')).toBeInTheDocument()
        expect(screen.getByTestId('help-nav-desktop')).toBeInTheDocument()
        expect(screen.getByTestId('help-nav-mobile')).toBeInTheDocument()
        expect(
            screen.getByRole('heading', { level: 1, name: 'Moving a system' }),
        ).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'the module' })).toHaveAttribute(
            'href',
            '/help/systemsMoving',
        )
    })

    it('scrolls inside its own container so the header and nav stay put', () => {
        renderPage()

        expect(screen.getByTestId('help-page')).toHaveClass('h-dvh', 'overflow-hidden')
        expect(screen.getByTestId('help-scroll-container')).toHaveClass('overflow-y-auto')
    })
})

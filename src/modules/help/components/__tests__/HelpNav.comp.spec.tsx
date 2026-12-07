import { render, screen, within } from '@testing-library/react'
import { IntlProvider } from 'react-intl'

import { messages } from '@/i18n/src/messages'

import { NAV } from '../__fixtures__/helpNav.fixtures'
import { HelpNav } from '../HelpNav.comp'

const renderNav = (currentHref: string) =>
    render(
        <IntlProvider locale="en" messages={messages.en}>
            <HelpNav nav={NAV} currentHref={currentHref} />
        </IntlProvider>,
    )

describe('HelpNav', () => {
    it('has a translated accessible name', () => {
        renderNav('/help')

        expect(screen.getByRole('navigation', { name: 'User manual' })).toBeInTheDocument()
    })

    it('lists general docs and every module', () => {
        renderNav('/help')

        const links = screen.getAllByTestId('help-nav-link').map(link => link.getAttribute('href'))
        expect(links).toEqual([
            '/help',
            '/help/getting-around',
            '/help/systems',
            '/help/systemsMoving',
        ])
    })

    it('marks the current page and expands only its module', () => {
        renderNav('/help/systemsMoving/workflows/moving-a-system')

        const current = screen.getByRole('link', { current: 'page' })
        expect(current).toHaveAttribute('href', '/help/systemsMoving/workflows/moving-a-system')
        // `/help/systems` is a prefix of `/help/systemsMoving` but must stay collapsed
        expect(screen.queryByRole('link', { name: 'Exporting CSV' })).toBeNull()
    })

    it('expands a module on its README page', () => {
        renderNav('/help/systems')

        const nav = screen.getByRole('navigation')
        expect(within(nav).getByRole('link', { name: 'Exporting CSV' })).toBeInTheDocument()
    })
})

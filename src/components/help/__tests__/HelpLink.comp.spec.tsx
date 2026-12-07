import { act, fireEvent, render, screen } from '@testing-library/react'
import { IntlProvider } from 'react-intl'

import { messages } from '@/i18n/src/messages'

import { HelpLink } from '../HelpLink.comp'

const renderHelpLink = (topic: Parameters<typeof HelpLink>[0]['topic']) =>
    render(
        <IntlProvider locale="en" messages={messages.en}>
            <HelpLink topic={topic} />
        </IntlProvider>,
    )

describe('HelpLink', () => {
    it('opens the mapped manual page in a new tab', () => {
        renderHelpLink('orders')

        const link = screen.getByTestId('help-link')
        expect(link).toHaveAttribute('href', '/help/orders')
        expect(link).toHaveAttribute('target', '_blank')
        expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
    })

    it('links contextual topics to their workflow page', () => {
        renderHelpLink('editSystem')

        expect(screen.getByTestId('help-link')).toHaveAttribute(
            'href',
            '/help/systemHierarchy/workflows/editing-system-details',
        )
    })

    it('is labelled and shows the "Open user manual" tooltip on focus', async () => {
        renderHelpLink('catalogue')

        const link = screen.getByRole('link', { name: 'Open user manual' })
        await act(async () => {
            fireEvent.focus(link)
        })

        expect((await screen.findAllByText('Open user manual')).length).toBeGreaterThan(0)
    })
})

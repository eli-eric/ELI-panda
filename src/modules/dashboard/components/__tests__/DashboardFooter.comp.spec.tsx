import { render, screen } from '@testing-library/react'
import { IntlProvider } from 'react-intl'

import { messages } from '@/i18n/src/messages'

import { DashboardFooter } from '../DashboardFooter.comp'

const renderFooter = () =>
    render(
        <IntlProvider locale="en" messages={messages.en}>
            <DashboardFooter />
        </IntlProvider>,
    )

describe('DashboardFooter', () => {
    it('renders the support / feedback mail link', () => {
        renderFooter()

        const link = screen.getByTestId('dashboard-support-link')
        expect(link).toHaveAttribute('href', 'mailto:jiri.svacha@eli-beams.eu')
        expect(link).toHaveTextContent('Support / Feedback')
    })

    it('links to the in-app user manual', () => {
        renderFooter()

        const link = screen.getByTestId('dashboard-user-manual-link')
        expect(link).toHaveAttribute('href', '/help')
        expect(link).toHaveTextContent('User manual')
    })
})

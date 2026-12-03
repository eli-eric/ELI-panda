import { render, screen } from '@testing-library/react'
import { IntlProvider } from 'react-intl'

import { messages } from '@/i18n/src/messages'

import { DashboardFooter } from '../DashboardFooter.comp'

describe('DashboardFooter', () => {
    it('renders the support / feedback mail link', () => {
        render(
            <IntlProvider locale="en" messages={messages.en}>
                <DashboardFooter />
            </IntlProvider>,
        )

        const link = screen.getByTestId('dashboard-support-link')
        expect(link).toHaveAttribute('href', 'mailto:jiri.svacha@eli-beams.eu')
        expect(link).toHaveTextContent('Support / Feedback')
    })
})

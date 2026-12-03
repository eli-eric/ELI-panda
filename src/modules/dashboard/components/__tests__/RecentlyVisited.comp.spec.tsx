import { fireEvent, render, screen, within } from '@testing-library/react'
import { IntlProvider } from 'react-intl'

import { messages } from '@/i18n/src/messages'
import type { RecentVisits } from '@/modules/shared/recentVisits'
import { PATH } from '@/types/constants/paths'

import { RecentlyVisited } from '../RecentlyVisited.comp'

const NOW = new Date('2026-12-03T12:00:00Z').getTime()
const MINUTE = 60 * 1000

const EMPTY: RecentVisits = { system: [], order: [], catalogueItem: [] }

const renderComp = (visits: RecentVisits, onClear = jest.fn()) =>
    render(
        <IntlProvider locale="en" messages={messages.en}>
            <RecentlyVisited visits={visits} onClear={onClear} now={NOW} />
        </IntlProvider>,
    )

describe('RecentlyVisited', () => {
    it('renders the three columns in order: Systems, Orders, Catalogue', () => {
        renderComp(EMPTY)

        const columns = screen.getAllByTestId(/^recent-visits-column-/)
        expect(columns.map(c => c.getAttribute('data-testid'))).toEqual([
            'recent-visits-column-system',
            'recent-visits-column-order',
            'recent-visits-column-catalogueItem',
        ])
        expect(within(columns[0]).getByText('Systems')).toBeInTheDocument()
        expect(within(columns[1]).getByText('Orders')).toBeInTheDocument()
        expect(within(columns[2]).getByText('Catalogue')).toBeInTheDocument()
    })

    it('shows an empty state per column and no clear action when nothing was visited', () => {
        renderComp(EMPTY)

        expect(screen.getByTestId('recent-visits-empty-system')).toBeInTheDocument()
        expect(screen.getByText('No systems opened yet')).toBeInTheDocument()
        expect(screen.getByText('No orders opened yet')).toBeInTheDocument()
        expect(screen.getByText('No catalogue items opened yet')).toBeInTheDocument()
        expect(screen.queryByTestId('recent-visits-clear')).not.toBeInTheDocument()
    })

    it('renders entries as deep links with name, code and relative time', () => {
        renderComp({
            ...EMPTY,
            system: [{ uid: 's-1', name: 'Laser', code: 'L-01', visitedAt: NOW - 5 * MINUTE }],
            order: [{ uid: 'o-1', name: 'Mirrors', code: 'PO-7', visitedAt: NOW - 2 * 60 * MINUTE }],
            catalogueItem: [{ uid: 'c-1', name: 'Lens', visitedAt: NOW - MINUTE }],
        })

        const system = screen.getByTestId('recent-visit-system-s-1')
        expect(system).toHaveAttribute('href', `${PATH.SYSTEMS_EXPLORER}?leaf=s-1`)
        expect(system).toHaveTextContent('Laser')
        expect(system).toHaveTextContent('L-01')
        expect(system).toHaveTextContent('5 minutes ago')

        expect(screen.getByTestId('recent-visit-order-o-1')).toHaveAttribute(
            'href',
            `${PATH.ORDER}/o-1`,
        )
        expect(screen.getByTestId('recent-visit-order-o-1')).toHaveTextContent('about 2 hours ago')
        expect(screen.getByTestId('recent-visit-catalogueItem-c-1')).toHaveAttribute(
            'href',
            `${PATH.CATALOGUE_EXPLORER}?item=c-1&tab=detail`,
        )
        expect(screen.queryByText('No systems opened yet')).not.toBeInTheDocument()
    })

    it('shows at most 5 entries per column', () => {
        const system = Array.from({ length: 8 }, (_, i) => ({
            uid: `s-${i}`,
            name: `System ${i}`,
            visitedAt: NOW - i * MINUTE,
        }))
        renderComp({ ...EMPTY, system })

        const column = screen.getByTestId('recent-visits-column-system')
        expect(within(column).getAllByRole('link')).toHaveLength(5)
        expect(screen.queryByTestId('recent-visit-system-s-5')).not.toBeInTheDocument()
    })

    it('clears the list', () => {
        const onClear = jest.fn()
        renderComp(
            { ...EMPTY, order: [{ uid: 'o-1', name: 'Mirrors', visitedAt: NOW }] },
            onClear,
        )

        fireEvent.click(screen.getByTestId('recent-visits-clear'))

        expect(onClear).toHaveBeenCalledTimes(1)
    })
})

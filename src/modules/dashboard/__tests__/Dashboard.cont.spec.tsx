import { render, screen } from '@testing-library/react'
import { useSession } from 'next-auth/react'
import { IntlProvider } from 'react-intl'

import { messages } from '@/i18n/src/messages'
import { useRecentVisitsStore } from '@/modules/shared/recentVisits'
import { PATH } from '@/types/constants/paths'
import { ROLE } from '@/types/constants/roles'

import { DashboardContainer } from '../Dashboard.cont'

jest.mock('next-auth/react', () => ({ useSession: jest.fn() }))
jest.mock('@/hooks/useAccessControl', () => ({ useAccessControl: () => () => false }))
jest.mock('@/modules/shared/fileManager/FileManager', () => ({
    __esModule: true,
    default: () => <div data-testid="general-files-stub" />,
}))
jest.mock('@/modules/catalogueItem/components/statistics/CatalogueStatistics.cont', () => ({
    CatalogueStatisticsContainer: () => <div data-testid="catalogue-statistics-stub" />,
}))

const renderDashboard = () =>
    render(
        <IntlProvider locale="en" messages={messages.en}>
            <DashboardContainer />
        </IntlProvider>,
    )

describe('DashboardContainer', () => {
    beforeEach(() => {
        localStorage.clear()
        useRecentVisitsStore.setState({ visitsByUser: {} })
        ;(useSession as jest.Mock).mockReturnValue({
            data: { user: { uid: 'u-1', roles: [ROLE.BASICS, ROLE.SYSTEMS_VIEW] } },
        })
    })

    it('renders the sections in order: recent, quick nav, files, statistics, footer', () => {
        renderDashboard()

        const ids = [
            'recently-visited',
            'quick-navigation',
            'general-files-stub',
            'catalogue-statistics-section',
            'dashboard-footer',
        ]
        const nodes = ids.map(id => screen.getByTestId(id))
        nodes.slice(1).forEach((node, i) => {
            expect(
                nodes[i].compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING,
            ).toBeTruthy()
        })
    })

    it('shows the stored recent visits of the signed-in user', () => {
        useRecentVisitsStore
            .getState()
            .recordVisit('u-1', 'system', { uid: 's-1', name: 'Laser' }, Date.now())
        useRecentVisitsStore.setState({ visitsByUser: {} })

        renderDashboard()

        expect(screen.getByTestId('recent-visit-system-s-1')).toHaveTextContent('Laser')
    })

    it('generates quick navigation from the role-filtered nav config', () => {
        renderDashboard()

        expect(screen.getByTestId('quick-nav-systems')).toHaveAttribute(
            'href',
            PATH.SYSTEMS_EXPLORER,
        )
        expect(screen.getByTestId('quick-nav-services')).toBeInTheDocument()
        expect(screen.queryByTestId('quick-nav-orders')).not.toBeInTheDocument()
        expect(screen.queryByTestId('quick-nav-administration')).not.toBeInTheDocument()
    })

    it('no longer renders the changelog or the global search hint card', () => {
        renderDashboard()

        expect(screen.queryByText('Version History')).not.toBeInTheDocument()
        expect(screen.queryByText(/to open global search/)).not.toBeInTheDocument()
    })
})

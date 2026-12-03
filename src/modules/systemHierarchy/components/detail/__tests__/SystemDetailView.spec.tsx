import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { IntlProvider } from 'react-intl'

import { useRecentVisitsStore } from '@/modules/shared/recentVisits'

import { SystemDetailViewContainer } from '../SystemDetailView.cont'

const mockClearSelection = jest.fn()
let mockSelectedLeafUid: string | null = 'sys-1'

// recent-visit recording reads the session; signed out (null) = no recording
let mockSession: { user: { uid: string } } | null = null
jest.mock('next-auth/react', () => ({ useSession: () => ({ data: mockSession }) }))

jest.mock('../../../hooks/useHierarchyNavigation', () => ({
    useHierarchyNavigation: () => ({
        selectedLeafUid: mockSelectedLeafUid,
        goBackToLeaves: jest.fn(),
        selectParent: jest.fn(),
        clearSelection: mockClearSelection,
    }),
}))

let mockSystem: { uid: string; name: string } | null = null
let mockIsLoading = false
let mockIsFetching = false
let mockIsSeeded = false
let mockIsNotFound = false
let mockError: Error | null = null
const mockRefetch = jest.fn()

jest.mock('@/modules/shared/system/system-detail', () => ({
    useSystemDetail: () => ({
        system: mockSystem,
        isLoading: mockIsLoading,
        isFetching: mockIsFetching,
        isSeeded: mockIsSeeded,
        isNotFound: mockIsNotFound,
        error: mockError,
        refetch: mockRefetch,
    }),
}))

jest.mock('../SystemDetailHeader.comp', () => ({
    SystemDetailHeader: () => <div data-testid="detail-header-stub" />,
}))
jest.mock('../SystemDetailTabs.cont', () => ({
    SystemDetailTabsContainer: () => <div data-testid="detail-tabs-stub" />,
}))
jest.mock(
    '@/modules/shared/system/edit-permission/components/SystemEditRestrictionBanner.comp',
    () => ({
        SystemEditRestrictionBanner: () => <div data-testid="edit-restriction-banner-stub" />,
    }),
)
jest.mock('@/modules/shared/system/edit-permission/hooks/useSystemEditPermission', () => ({
    useSystemEditPermission: () => ({
        canEdit: true,
        responsibles: [],
        status: 'allowed',
        refetch: jest.fn(),
    }),
}))

const messages: Record<string, string> = {
    'systemHierarchy.detail.notFoundTitle': 'System not found',
    'systemHierarchy.detail.notFoundDescription':
        'The system may have been deleted or the link is no longer valid.',
    'systemHierarchy.detail.notFoundBack': 'Back to hierarchy',
    'systemHierarchy.detail.loadErrorTitle': 'Failed to load system',
    'systemHierarchy.detail.loadErrorDescription':
        'Something went wrong while loading the system detail.',
    'common.buttons.retry': 'Retry',
}

const renderView = () =>
    render(
        <IntlProvider locale="en" messages={messages}>
            <SystemDetailViewContainer />
        </IntlProvider>,
    )

describe('SystemDetailViewContainer', () => {
    beforeEach(() => {
        mockSystem = null
        mockIsLoading = false
        mockIsFetching = false
        mockError = null
        mockIsSeeded = false
        mockIsNotFound = false
        mockSelectedLeafUid = 'sys-1'
        mockSession = null
        mockClearSelection.mockClear()
        mockRefetch.mockClear()
    })

    it('records a recent visit once the real detail has loaded', () => {
        localStorage.clear()
        useRecentVisitsStore.setState({ visitsByUser: {} })
        mockSession = { user: { uid: 'u-1' } }
        mockSystem = { uid: 'sys-1', name: 'Laser' }

        mockIsSeeded = true
        const { unmount } = renderView()
        expect(useRecentVisitsStore.getState().getVisits('u-1').system).toEqual([])
        unmount()

        mockIsSeeded = false
        renderView()
        expect(useRecentVisitsStore.getState().getVisits('u-1').system).toEqual([
            expect.objectContaining({ uid: 'sys-1', name: 'Laser' }),
        ])
    })

    it('renders skeleton while loading', () => {
        mockIsLoading = true
        renderView()
        expect(screen.getByTestId('system-detail-skeleton')).toBeInTheDocument()
        expect(screen.queryByTestId('system-detail-not-found')).not.toBeInTheDocument()
        expect(screen.queryByTestId('detail-tabs-stub')).not.toBeInTheDocument()
    })

    it('renders error state with retry when the fetch failed', () => {
        mockError = new Error('network down')
        renderView()
        expect(screen.getByTestId('system-detail-error')).toBeInTheDocument()
        expect(screen.queryByTestId('system-detail-not-found')).not.toBeInTheDocument()
        fireEvent.click(screen.getByText('Retry'))
        expect(mockRefetch).toHaveBeenCalled()
    })

    it('renders not-found state when query settles without a match', () => {
        renderView()
        expect(screen.getByTestId('system-detail-not-found')).toBeInTheDocument()
        expect(screen.getByText('System not found')).toBeInTheDocument()
    })

    it('not-found back button clears the selection', () => {
        renderView()
        fireEvent.click(screen.getByText('Back to hierarchy'))
        expect(mockClearSelection).toHaveBeenCalled()
    })

    it('renders header and tabs when system is loaded', () => {
        mockSystem = { uid: 'sys-1', name: 'Test System' }
        renderView()
        expect(screen.getByTestId('detail-header-stub')).toBeInTheDocument()
        expect(screen.getByTestId('detail-tabs-stub')).toBeInTheDocument()
    })

    it('renders not-found on a 404 even when a navigation seed is cached', () => {
        mockSystem = { uid: 'sys-1', name: 'Seeded' }
        mockIsSeeded = true
        mockIsNotFound = true
        mockError = new Error('404')
        renderView()
        expect(screen.getByTestId('system-detail-not-found')).toBeInTheDocument()
    })

    it('shows the header from the seed and a body skeleton until the real detail lands', () => {
        mockSystem = { uid: 'sys-1', name: 'Seeded' }
        mockIsSeeded = true
        renderView()
        expect(screen.getByTestId('detail-header-stub')).toBeInTheDocument()
        expect(screen.getByTestId('system-detail-body-skeleton')).toBeInTheDocument()
        expect(screen.queryByTestId('detail-tabs-stub')).not.toBeInTheDocument()
    })

    it('never forces a refetch itself (the stale seed / key change fetches)', () => {
        mockSystem = { uid: 'sys-1', name: 'Test System' }
        const { rerender } = renderView()
        mockSelectedLeafUid = 'sys-2'
        rerender(
            <IntlProvider locale="en" messages={messages}>
                <SystemDetailViewContainer />
            </IntlProvider>,
        )
        expect(mockRefetch).not.toHaveBeenCalled()
    })
})

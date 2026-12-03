import { render, screen } from '@testing-library/react'
import { IntlProvider } from 'react-intl'

import { messages } from '@/i18n/src/messages'
import { ROLE } from '@/types/constants/roles'

import { HeaderWithButtons } from '../HeaderWithButtons'

const mockUsePermission = jest.fn()

jest.mock('@/components/ui/sidebar', () => ({ SidebarTrigger: () => <button /> }))
jest.mock('next/router', () => ({ useRouter: () => ({ back: jest.fn() }) }))
jest.mock('@/hooks/usePermission', () => ({
    __esModule: true,
    default: () => mockUsePermission(),
}))

const renderHeader = (canEdit: boolean) => {
    mockUsePermission.mockReturnValue(canEdit)
    return render(
        <IntlProvider locale="en" messages={messages.en}>
            <HeaderWithButtons
                editRole={ROLE.ORDERS_EDIT}
                title="Order"
                customElement={<span data-testid="custom" />}
            />
        </IntlProvider>,
    )
}

describe('HeaderWithButtons custom element dividers', () => {
    it('separates the custom element from Back and Save buttons for editors', () => {
        renderHeader(true)

        expect(screen.getAllByTestId('header-divider')).toHaveLength(2)
    })

    it('renders no dangling right divider for view-only users', () => {
        renderHeader(false)

        expect(screen.getAllByTestId('header-divider')).toHaveLength(1)
        expect(screen.queryByRole('button', { name: 'Save' })).toBeNull()
    })
})

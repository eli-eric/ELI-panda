import { render, screen } from '@testing-library/react'
import { LayoutGrid, ShoppingCart } from 'lucide-react'
import { IntlProvider } from 'react-intl'

import { messages } from '@/i18n/src/messages'
import type { QuickNavItem } from '@/lib/navigation/quickNav'
import { PATH } from '@/types/constants/paths'

import { QuickNavigation } from '../QuickNavigation.comp'

const ITEMS: QuickNavItem[] = [
    {
        title: 'Systems',
        url: PATH.SYSTEMS_EXPLORER,
        labelId: 'common.navigation.items.systems',
        icon: LayoutGrid,
    },
    {
        title: 'Room Cards',
        url: PATH.ROOM_CARDS,
        labelId: 'common.navigation.items.roomCards',
        icon: ShoppingCart,
    },
]

const renderComp = (items: QuickNavItem[]) =>
    render(
        <IntlProvider locale="en" messages={messages.en}>
            <QuickNavigation items={items} />
        </IntlProvider>,
    )

describe('QuickNavigation', () => {
    it('renders a compact translated link per module', () => {
        renderComp(ITEMS)

        const systems = screen.getByTestId('quick-nav-systems')
        expect(systems).toHaveAttribute('href', PATH.SYSTEMS_EXPLORER)
        expect(systems).toHaveTextContent('Systems')
        expect(screen.getByTestId('quick-nav-room-cards')).toHaveAttribute('href', PATH.ROOM_CARDS)
        expect(screen.getByText('Quick navigation')).toBeInTheDocument()
    })

    it('renders nothing when the user has no modules', () => {
        renderComp([])

        expect(screen.queryByTestId('quick-navigation')).not.toBeInTheDocument()
    })
})

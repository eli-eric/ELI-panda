import { useSession } from 'next-auth/react'
import { type FC, useMemo } from 'react'

import { NAV_ITEMS, OTHERS_NAV_ITEMS } from '@/lib/navigation/config'
import { buildQuickNavItems } from '@/lib/navigation/quickNav'

import { QuickNavigation } from './QuickNavigation.comp'

const ALL_NAV_ITEMS = [...NAV_ITEMS, ...OTHERS_NAV_ITEMS]

export const QuickNavigationContainer: FC = () => {
    const { data } = useSession()
    const roles = data?.user?.roles
    const items = useMemo(() => buildQuickNavItems(ALL_NAV_ITEMS, roles), [roles])

    return <QuickNavigation items={items} />
}

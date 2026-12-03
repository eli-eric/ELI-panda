import { useSession } from 'next-auth/react'
import { type FC, useMemo } from 'react'

import { QUICK_NAV_SOURCE_ITEMS } from '@/lib/navigation/config'
import { buildQuickNavItems } from '@/lib/navigation/quickNav'

import { QuickNavigation } from './QuickNavigation.comp'

export const QuickNavigationContainer: FC = () => {
    const { data } = useSession()
    const roles = data?.user?.roles
    const items = useMemo(() => buildQuickNavItems(QUICK_NAV_SOURCE_ITEMS, roles), [roles])

    return <QuickNavigation items={items} />
}

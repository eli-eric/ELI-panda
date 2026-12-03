import type { LucideIcon } from 'lucide-react'

import { PATH } from '@/types/constants/paths'
import type { ROLE } from '@/types/constants/roles'

import type { NavigationItem } from './types'
import { filterNavigationByPermission } from './utils'

export interface QuickNavItem {
    title: string
    url: string
    labelId: string
    icon?: LucideIcon
}

const isDashboardItem = (item: NavigationItem): boolean => item.url === PATH.DASHBOARD

const toQuickNavItem = (item: NavigationItem): QuickNavItem => ({
    title: item.title,
    url: item.quickNavUrl ?? item.url,
    labelId: item.labelId ?? item.title,
    icon: item.icon,
})

/**
 * Dashboard quick navigation: the top-level modules the user can access (same roles +
 * feature flags as the sidebar, plus `DASHBOARD_ONLY_NAV_ITEMS`), minus the dashboard.
 */
export const buildQuickNavItems = (items: NavigationItem[], roles?: ROLE[]): QuickNavItem[] =>
    filterNavigationByPermission(items, roles)
        .filter(item => !isDashboardItem(item))
        .map(toQuickNavItem)

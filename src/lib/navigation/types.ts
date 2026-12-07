import type { LucideIcon } from 'lucide-react'

import type { ROLE } from '@/types/constants/roles'

export interface NavigationItem {
    title: string
    url: string
    role: ROLE
    icon?: LucideIcon
    items?: NavigationSubItem[]
    /** i18n message id of the label (dashboard quick navigation) */
    labelId?: string
    /** where the dashboard quick navigation links to, when not `url` (e.g. the explorer) */
    quickNavUrl?: string
}

export interface NavigationSubItem {
    title: string
    url: string
    /** shown when the user has this role, or any of these roles */
    role: ROLE | ROLE[]
}

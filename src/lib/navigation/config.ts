import {
    CircleHelp,
    Cog,
    Cpu,
    CreditCard,
    Home,
    Image as ImageIcon,
    Layers,
    LayoutGrid,
    Library,
    ShoppingCart,
    Table,
    Users,
} from 'lucide-react'

import { isFeatureEnabled } from '@/config/featureFlags'
import { message } from '@/i18n/src/messages'
import { PATH } from '@/types/constants/paths'
import { ROLE } from '@/types/constants/roles'

import type { NavigationItem } from './types'

const labels = message.common.navigation.items

export const NAV_ITEMS: NavigationItem[] = [
    {
        title: 'Dashboard',
        labelId: labels.dashboard,
        url: PATH.DASHBOARD,
        role: ROLE.BASICS,
        icon: Home,
    },
    {
        title: 'Systems',
        labelId: labels.systems,
        quickNavUrl: PATH.SYSTEMS_EXPLORER,
        url: PATH.SYSTEMS,
        role: ROLE.SYSTEMS_VIEW,
        icon: LayoutGrid,
        items: [
            { title: 'Overview', url: PATH.SYSTEMS, role: ROLE.SYSTEMS_VIEW },
            { title: 'Moving', url: PATH.SYSTEMS_MOVING, role: ROLE.SYSTEM_EDIT },
            { title: 'System Relations', url: PATH.SYSTEM_RELATIONS, role: ROLE.SYSTEM_EDIT },
            {
                title: 'System Type Edit',
                url: PATH.SYSTEM_TYPE_EDIT,
                // same roles as PATH_ROLES_CONFIG; API writes need system-types-edit (admin alone: 401)
                role: [ROLE.SYSTEM_TYPE_EDIT, ROLE.SYSTEM_TYPE_VIEW],
            },
            {
                title: 'Multi Move',
                url: PATH.SYSTEMS_MULTI_MOVE,
                role: ROLE.SYSTEM_EDIT,
            },
            { title: 'Explorer', url: PATH.SYSTEMS_EXPLORER, role: ROLE.SYSTEMS_VIEW },
            { title: 'Zones', url: PATH.ZONES, role: ROLE.ZONES_VIEW },
        ],
    },
    {
        title: 'Control Systems',
        labelId: labels.controlSystems,
        url: PATH.CONTROL_SYSTEMS,
        role: ROLE.CONTROL_SYSTEMS_VIEW,
        icon: Cpu,
        items: [
            {
                title: 'Overview',
                url: PATH.CONTROL_SYSTEMS,
                role: ROLE.CONTROL_SYSTEMS_VIEW,
            },
            {
                title: 'Create System Codes',
                url: PATH.CONTROL_SYSTEMS_CREATE,
                role: ROLE.CONTROL_SYSTEMS_EDIT,
            },
        ],
    },
    {
        title: 'Catalogue',
        labelId: labels.catalogue,
        quickNavUrl: PATH.CATALOGUE_EXPLORER,
        url: PATH.CATALOGUE,
        role: ROLE.CATALOGUE_VIEW,
        icon: Layers,
        items: [
            { title: 'Overview', url: PATH.CATALOGUE, role: ROLE.CATALOGUE_VIEW },
            { title: 'Explorer', url: PATH.CATALOGUE_EXPLORER, role: ROLE.CATALOGUE_VIEW },
        ],
    },
    {
        title: 'Orders',
        labelId: labels.orders,
        url: PATH.ORDERS,
        role: ROLE.ORDERS_VIEW,
        icon: ShoppingCart,
    },
    {
        title: 'Room Cards',
        labelId: labels.roomCards,
        url: PATH.ROOM_CARDS,
        role: ROLE.ROOM_CARD_VIEW,
        icon: CreditCard,
    },
    {
        title: 'Publications',
        labelId: labels.publications,
        url: PATH.PUBLICATIONS,
        role: ROLE.PUBLICATIONS_VIEW,
        icon: Library,
        items: [
            {
                title: 'Overview',
                url: PATH.PUBLICATIONS,
                role: ROLE.PUBLICATIONS_VIEW,
            },
            {
                title: 'Researchers',
                url: PATH.RESEARCHERS,
                role: ROLE.PUBLICATIONS_EDIT,
            },
            {
                title: 'Grants',
                url: PATH.GRANTS,
                role: ROLE.PUBLICATIONS_EDIT,
            },
        ],
    },
    {
        title: 'Services',
        labelId: labels.services,
        url: PATH.SERVICES,
        role: ROLE.BASICS,
        icon: Cog,
    },
    {
        // facility layout — open to everyone
        title: 'Layout',
        labelId: labels.layout,
        url: PATH.LAYOUT,
        role: ROLE.BASICS,
        icon: ImageIcon,
    },
]

export const OTHERS_NAV_ITEMS: NavigationItem[] = [
    {
        title: 'Codebooks',
        labelId: labels.codebooks,
        url: PATH.CODEBOOKS,
        role: ROLE.BASICS,
        icon: Table,
    },
    {
        title: 'Administration',
        labelId: labels.administration,
        url: PATH.ADMIN_USERS,
        role: ROLE.ADMIN,
        icon: Users,
        items: [
            { title: 'Users', url: PATH.ADMIN_USERS, role: ROLE.ADMIN },
            ...(isFeatureEnabled('enableTeamResponsibility')
                ? [{ title: 'Teams', url: PATH.ADMIN_TEAMS, role: ROLE.ADMIN }]
                : []),
            { title: 'Item containers', url: PATH.ADMIN_ITEM_CONTAINERS, role: ROLE.ADMIN },
        ],
    },
    {
        // in-app user manual — open to everyone
        title: 'Help',
        labelId: labels.help,
        url: PATH.HELP,
        role: ROLE.BASICS,
        icon: CircleHelp,
    },
]

/** Everything the dashboard quick navigation is built from (filtered by role later). */
export const QUICK_NAV_SOURCE_ITEMS: NavigationItem[] = [...NAV_ITEMS, ...OTHERS_NAV_ITEMS]

export const PROTECTED_PATHS = [
    PATH.DASHBOARD,
    PATH.CATALOGUE,
    PATH.CATALOGUE_EXPLORER,
    PATH.SYSTEMS,
    PATH.SYSTEM,
    PATH.REPORTS,
    PATH.ORDERS,
    PATH.ROOM_CARD,
    PATH.ROOM_CARDS,
    PATH.ADMIN_USERS,
    PATH.ADMIN_USER,
    PATH.ADMIN_TEAMS,
    PATH.ADMIN_ITEM_CONTAINERS,
    PATH.ADMIN,
    PATH.PROFILE_GENERAL,
    PATH.PROFILE_SECURITY,
    PATH.PROFILE_TEAM,
    PATH.SYSTEMS_MOVING,
    PATH.SYSTEM_ALIAS,
    PATH.PUBLICATIONS,
    PATH.PUBLICATION,
    PATH.SERVICES,
    PATH.SERVICE,
    PATH.GRANTS,
    PATH.RESEARCHERS,
    PATH.CONTROL_SYSTEMS,
    PATH.CONTROL_SYSTEMS_CREATE,
    PATH.SYSTEMS_EXPLORER,
    PATH.SYSTEMS_HIERARCHY,
    PATH.ZONES,
    PATH.HELP,
    PATH.HELP_IMAGES,
]

export const PATH_ROLES_CONFIG: Record<PATH, ROLE[]> = {
    [PATH.CATALOGUE]: [ROLE.CATALOGUE_CATEGORY_EDIT, ROLE.CATALOGUE_EDIT, ROLE.CATALOGUE_VIEW],
    [PATH.CATALOGUE_ITEM]: [ROLE.CATALOGUE_CATEGORY_EDIT, ROLE.CATALOGUE_EDIT, ROLE.CATALOGUE_VIEW],
    [PATH.CATALOGUE_EXPLORER]: [
        ROLE.CATALOGUE_CATEGORY_EDIT,
        ROLE.CATALOGUE_EDIT,
        ROLE.CATALOGUE_VIEW,
    ],
    [PATH.DASHBOARD]: [ROLE.BASICS],
    [PATH.REPORTS]: [ROLE.REPORTS_VIEW],
    [PATH.SYSTEMS]: [ROLE.SYSTEM_EDIT, ROLE.SYSTEMS_VIEW],
    [PATH.ORDERS]: [ROLE.ORDERS_VIEW, ROLE.ORDERS_EDIT, ROLE.ORDERS_DELIVERY_EDIT],
    [PATH.ORDER]: [ROLE.ORDERS_VIEW, ROLE.ORDERS_EDIT, ROLE.ORDERS_DELIVERY_EDIT],
    [PATH.SYSTEM]: [ROLE.SYSTEM_EDIT, ROLE.SYSTEMS_VIEW],
    [PATH.SYSTEMS_MOVING]: [ROLE.SYSTEM_EDIT],
    [PATH.SYSTEM_RELATIONS]: [ROLE.SYSTEM_EDIT],
    [PATH.CODEBOOKS]: [ROLE.ADMIN],
    [PATH.ROOM_CARD]: [ROLE.ROOM_CARD_VIEW, ROLE.ROOM_CARD_EDIT],
    [PATH.ROOM_CARDS]: [ROLE.ROOM_CARD_VIEW, ROLE.ROOM_CARD_EDIT],
    [PATH.ADMIN_USERS]: [ROLE.ADMIN],
    [PATH.ADMIN_USER]: [ROLE.ADMIN],
    [PATH.ADMIN_TEAMS]: [ROLE.ADMIN],
    [PATH.ADMIN_ITEM_CONTAINERS]: [ROLE.ADMIN],
    [PATH.ADMIN]: [ROLE.ADMIN],
    [PATH.PROFILE_GENERAL]: [ROLE.BASICS],
    [PATH.PROFILE_SECURITY]: [ROLE.BASICS],
    [PATH.PROFILE_TEAM]: [ROLE.BASICS],
    [PATH.SYSTEM_ALIAS]: [ROLE.SYSTEMS_VIEW],
    [PATH.SYSTEM_TYPE_EDIT]: [ROLE.SYSTEM_TYPE_EDIT, ROLE.SYSTEM_TYPE_VIEW],
    [PATH.PUBLICATIONS]: [ROLE.BASICS],
    [PATH.PUBLICATION]: [ROLE.BASICS],
    [PATH.SERVICES]: [ROLE.BASICS],
    [PATH.SERVICE]: [ROLE.BASICS],
    [PATH.ROOT]: [],
    [PATH.LAYOUT]: [],
    [PATH.SYSTEM_ITEM]: [ROLE.SYSTEM_EDIT, ROLE.SYSTEMS_VIEW],
    [PATH.SYSTEMS_MULTI_MOVE]: [ROLE.SYSTEM_EDIT],
    [PATH.RESEARCHERS]: [ROLE.PUBLICATIONS_EDIT],
    [PATH.CONTROL_SYSTEMS]: [ROLE.CONTROL_SYSTEMS_VIEW, ROLE.CONTROL_SYSTEMS_EDIT],
    [PATH.GRANTS]: [ROLE.PUBLICATIONS_EDIT],
    [PATH.CONTROL_SYSTEMS_CREATE]: [ROLE.CONTROL_SYSTEMS_EDIT],
    [PATH.SYSTEMS_EXPLORER]: [ROLE.SYSTEM_EDIT, ROLE.SYSTEMS_VIEW],
    [PATH.SYSTEMS_HIERARCHY]: [ROLE.SYSTEM_EDIT, ROLE.SYSTEMS_VIEW],
    [PATH.ZONES]: [ROLE.ZONES_VIEW, ROLE.ZONES_EDIT],
    [PATH.NOT_FOUND]: [],
    [PATH.HELP]: [ROLE.BASICS],
    [PATH.HELP_IMAGES]: [ROLE.BASICS],
}

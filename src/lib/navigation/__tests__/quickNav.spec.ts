import { messages } from '@/i18n/src/messages'
import { PATH } from '@/types/constants/paths'
import { ROLE } from '@/types/constants/roles'

import { NAV_ITEMS, OTHERS_NAV_ITEMS } from '../config'
import { buildQuickNavItems } from '../quickNav'

const ALL_ITEMS = [...NAV_ITEMS, ...OTHERS_NAV_ITEMS]
const ALL_ROLES = Object.values(ROLE)

describe('buildQuickNavItems', () => {
    it('lists every module from the sidebar config except the dashboard itself', () => {
        const urls = buildQuickNavItems(ALL_ITEMS, ALL_ROLES).map(item => item.url)

        expect(urls).not.toContain(PATH.DASHBOARD)
        expect(urls).toEqual([
            PATH.SYSTEMS_EXPLORER,
            PATH.CONTROL_SYSTEMS,
            PATH.CATALOGUE_EXPLORER,
            PATH.ORDERS,
            PATH.ROOM_CARDS,
            PATH.PUBLICATIONS,
            PATH.SERVICES,
            PATH.CODEBOOKS,
            PATH.ADMIN_USERS,
        ])
    })

    it('links Systems and Catalogue to their explorers', () => {
        const items = buildQuickNavItems(ALL_ITEMS, ALL_ROLES)

        expect(items.find(i => i.title === 'Systems')?.url).toBe(PATH.SYSTEMS_EXPLORER)
        expect(items.find(i => i.title === 'Catalogue')?.url).toBe(PATH.CATALOGUE_EXPLORER)
    })

    it('shows only the modules the user has a role for', () => {
        const titles = buildQuickNavItems(ALL_ITEMS, [ROLE.BASICS, ROLE.ORDERS_VIEW]).map(
            i => i.title,
        )

        expect(titles).toEqual(['Orders', 'Services', 'Codebooks'])
    })

    it('returns nothing without roles', () => {
        expect(buildQuickNavItems(ALL_ITEMS, undefined)).toEqual([])
        expect(buildQuickNavItems(ALL_ITEMS, [])).toEqual([])
    })

    it('gives every item an icon and a translated label', () => {
        buildQuickNavItems(ALL_ITEMS, ALL_ROLES).forEach(item => {
            expect(item.icon).toBeDefined()
            expect(messages.en[item.labelId]).toEqual(expect.any(String))
        })
    })
})

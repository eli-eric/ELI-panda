import { messages } from '@/i18n/src/messages'
import { PATH } from '@/types/constants/paths'
import { ROLE } from '@/types/constants/roles'

import { NAV_ITEMS, OTHERS_NAV_ITEMS, PATH_ROLES_CONFIG } from '../config'

describe('NAV_ITEMS', () => {
    it('is a non-empty array', () => {
        expect(Array.isArray(NAV_ITEMS)).toBe(true)
        expect(NAV_ITEMS.length).toBeGreaterThan(0)
    })

    it('every root item has title + url + role + icon', () => {
        NAV_ITEMS.forEach(item => {
            expect(typeof item.title).toBe('string')
            expect(item.title.length).toBeGreaterThan(0)
            expect(typeof item.url).toBe('string')
            expect(item.url.startsWith('/')).toBe(true)
            expect(typeof item.role).toBe('string')
            expect(Object.values(ROLE)).toContain(item.role)
            expect(item.icon).toBeDefined()
        })
    })

    it('every sub-item has title + url + role from ROLE enum', () => {
        NAV_ITEMS.forEach(item => {
            item.items?.forEach(sub => {
                expect(typeof sub.title).toBe('string')
                expect(sub.url.startsWith('/')).toBe(true)
                const roles = Array.isArray(sub.role) ? sub.role : [sub.role]
                expect(roles.length).toBeGreaterThan(0)
                roles.forEach(role => expect(Object.values(ROLE)).toContain(role))
            })
        })
    })

    it('starts with Dashboard', () => {
        expect(NAV_ITEMS[0].title).toBe('Dashboard')
    })

    it('Systems group contains Explorer + Moving sub-items', () => {
        const systems = NAV_ITEMS.find(i => i.title === 'Systems')
        expect(systems).toBeDefined()
        const titles = systems?.items?.map(s => s.title)
        expect(titles).toContain('Explorer')
        expect(titles).toContain('Moving')
    })

    it('every root item (incl. others) has a translated label', () => {
        ;[...NAV_ITEMS, ...OTHERS_NAV_ITEMS].forEach(item => {
            expect(item.labelId).toBeDefined()
            expect(messages.en[item.labelId as string]).toBe(item.title)
        })
    })
})

const toRoles = (role: ROLE | ROLE[]): ROLE[] => (Array.isArray(role) ? role : [role])

describe('sidebar vs route guard (PATH_ROLES_CONFIG)', () => {
    const subItems = NAV_ITEMS.find(item => item.title === 'Systems')?.items ?? []

    it('System Type Edit is shown to exactly the roles that can open the page', () => {
        const item = subItems.find(sub => sub.url === PATH.SYSTEM_TYPE_EDIT)!
        expect([...toRoles(item.role)].sort()).toEqual(
            [...PATH_ROLES_CONFIG[PATH.SYSTEM_TYPE_EDIT]].sort(),
        )
    })

    it('admin alone does not get System Type Edit (API accepts only system-types-edit)', () => {
        expect(PATH_ROLES_CONFIG[PATH.SYSTEM_TYPE_EDIT]).not.toContain(ROLE.ADMIN)
    })

    it('no Systems sidebar sub-item links to a page its roles cannot open', () => {
        const violations = subItems
            .filter(sub => sub.url in PATH_ROLES_CONFIG)
            .flatMap(sub => {
                const allowed = PATH_ROLES_CONFIG[sub.url as PATH]
                if (allowed.length === 0) return []
                return toRoles(sub.role)
                    .filter(role => !allowed.includes(role))
                    .map(role => `${sub.title}: ${role}`)
            })
        expect(violations).toEqual([])
    })
})

import { PATH } from '@/types/constants/paths'
import { ROLE } from '@/types/constants/roles'

import { PATH_ROLES_CONFIG, PROTECTED_PATHS } from '../config'

describe('/help route protection', () => {
    it('requires login', () => {
        expect(PATH.HELP).toBe('/help')
        expect(PROTECTED_PATHS).toContain(PATH.HELP)
    })

    it('is open to every logged-in user (basics role)', () => {
        expect(PATH_ROLES_CONFIG[PATH.HELP]).toEqual([ROLE.BASICS])
    })
})

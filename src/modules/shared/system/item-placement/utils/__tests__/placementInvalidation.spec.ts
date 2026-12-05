import { QueryClient } from '@tanstack/react-query'

import { plan, sysRef } from '../../__fixtures__/placement'
import { PHYSICAL_ITEMS_QUERY_KEY } from '../../api/placementApi'
import { SYSTEM_TARGET_SEARCH_QUERY_KEY } from '../../hooks/useSystemTargetSearch'
import {
    getAffectedSystemUids,
    invalidateAfterPlacement,
    invalidateStaleSystems,
} from '../placementInvalidation'

const invalidatedKeys = (spy: jest.SpyInstance) =>
    spy.mock.calls.map(([filters]) => filters?.queryKey?.[0]).filter(Boolean)

describe('placementInvalidation', () => {
    it('collects every touched system uid (never null new-system refs)', () => {
        const uids = getAffectedSystemUids(
            plan({
                releasedSpareLinks: [
                    { spareSystem: sysRef('spare', 'S'), coveredSystem: sysRef('covered', 'C') },
                ],
            }),
            ['known'],
        )
        expect(uids).toEqual(expect.arrayContaining(['sys', 'stock', 'spare', 'covered', 'known']))
        expect(uids).not.toContain(null)
    })

    it('after a placement also refreshes item and system searches', async () => {
        const client = new QueryClient()
        const spy = jest.spyOn(client, 'invalidateQueries')
        await invalidateAfterPlacement(client, plan())
        expect(invalidatedKeys(spy)).toEqual(
            expect.arrayContaining([PHYSICAL_ITEMS_QUERY_KEY, SYSTEM_TARGET_SEARCH_QUERY_KEY]),
        )
    })

    it('after a 409 refreshes details and both searches', async () => {
        const client = new QueryClient()
        const spy = jest.spyOn(client, 'invalidateQueries')
        await invalidateStaleSystems(client, ['sys'])
        expect(invalidatedKeys(spy)).toEqual(
            expect.arrayContaining([
                'systemDetail',
                PHYSICAL_ITEMS_QUERY_KEY,
                SYSTEM_TARGET_SEARCH_QUERY_KEY,
            ]),
        )
    })
})

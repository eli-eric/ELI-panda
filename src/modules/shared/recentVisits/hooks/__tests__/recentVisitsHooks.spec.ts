import { act, renderHook } from '@testing-library/react'
import { useSession } from 'next-auth/react'

import { useRecentVisitsStore } from '../../store/useRecentVisitsStore'
import type { RecentVisitEntity } from '../../types'
import { RECENT_VISIT_TYPES } from '../../types'
import { getRecentVisitsStorageKey } from '../../utils/recentVisits'
import { useRecentVisits } from '../useRecentVisits'
import { useRecordVisit } from '../useRecordVisit'

jest.mock('next-auth/react', () => ({ useSession: jest.fn() }))

const mockUseSession = useSession as jest.Mock

const signInAs = (user: { uid?: string; email?: string } | null) =>
    mockUseSession.mockReturnValue({
        data: user ? { user } : null,
        status: user ? 'authenticated' : 'unauthenticated',
    })

const SYSTEM: RecentVisitEntity = { uid: 's-1', name: 'Laser', code: 'L1' }

const storedSystems = (userKey: string) =>
    JSON.parse(localStorage.getItem(getRecentVisitsStorageKey(userKey)) ?? '{"system":[]}').system

describe('useRecordVisit', () => {
    beforeEach(() => {
        localStorage.clear()
        useRecentVisitsStore.setState({ visitsByUser: {} })
        signInAs({ uid: 'u-1', email: 'jan@eli.eu' })
    })

    it('records the entity for the signed-in user once it is loaded', () => {
        const { rerender } = renderHook(
            ({ entity }: { entity: RecentVisitEntity | null }) =>
                useRecordVisit(RECENT_VISIT_TYPES.SYSTEM, entity),
            { initialProps: { entity: null as RecentVisitEntity | null } },
        )
        expect(storedSystems('u-1')).toEqual([])

        rerender({ entity: SYSTEM })

        expect(storedSystems('u-1')).toEqual([
            expect.objectContaining({ uid: 's-1', name: 'Laser', code: 'L1' }),
        ])
    })

    it('records only once per entity, not on every render', () => {
        const now = jest.spyOn(Date, 'now').mockReturnValue(1000)
        const { rerender } = renderHook(
            ({ entity }) => useRecordVisit(RECENT_VISIT_TYPES.SYSTEM, entity),
            { initialProps: { entity: SYSTEM } },
        )
        now.mockReturnValue(2000)
        rerender({ entity: { ...SYSTEM } })
        expect(storedSystems('u-1')).toEqual([expect.objectContaining({ visitedAt: 1000 })])

        rerender({ entity: { uid: 's-2', name: 'Other' } })
        expect(storedSystems('u-1').map((v: { uid: string }) => v.uid)).toEqual(['s-2', 's-1'])
        now.mockRestore()
    })

    it('falls back to the email when the session has no uid', () => {
        signInAs({ email: 'jan@eli.eu' })
        renderHook(() => useRecordVisit(RECENT_VISIT_TYPES.SYSTEM, SYSTEM))

        expect(storedSystems('jan@eli.eu')).toHaveLength(1)
    })

    it('does nothing without a signed-in user', () => {
        signInAs(null)
        renderHook(() => useRecordVisit(RECENT_VISIT_TYPES.SYSTEM, SYSTEM))

        expect(localStorage.length).toBe(0)
    })
})

describe('useRecentVisits', () => {
    beforeEach(() => {
        localStorage.clear()
        useRecentVisitsStore.setState({ visitsByUser: {} })
        signInAs({ uid: 'u-1' })
    })

    it('loads the stored visits of the signed-in user', () => {
        localStorage.setItem(
            getRecentVisitsStorageKey('u-1'),
            JSON.stringify({ order: [{ uid: 'o-1', name: 'Order', visitedAt: 1 }] }),
        )
        localStorage.setItem(
            getRecentVisitsStorageKey('u-2'),
            JSON.stringify({ order: [{ uid: 'o-2', name: 'Foreign', visitedAt: 1 }] }),
        )

        const { result } = renderHook(() => useRecentVisits())

        expect(result.current.visits.order.map(v => v.uid)).toEqual(['o-1'])
    })

    it('clears the visits of the signed-in user', () => {
        useRecentVisitsStore
            .getState()
            .recordVisit('u-1', RECENT_VISIT_TYPES.ORDER, { uid: 'o-1', name: 'Order' })
        const { result } = renderHook(() => useRecentVisits())

        act(() => result.current.clear())

        expect(result.current.visits.order).toEqual([])
    })

    it('returns empty lists without a signed-in user', () => {
        signInAs(null)
        const { result } = renderHook(() => useRecentVisits())

        expect(result.current.visits).toEqual({ system: [], order: [], catalogueItem: [] })
    })
})

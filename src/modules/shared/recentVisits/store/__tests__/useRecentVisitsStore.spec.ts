import { RECENT_VISIT_TYPES,RECENT_VISITS_CAP } from '../../types'
import { getRecentVisitsStorageKey } from '../../utils/recentVisits'
import { useRecentVisitsStore } from '../useRecentVisitsStore'

const USER = 'user-1'
const OTHER_USER = 'user-2'

const visitsOf = (userKey: string) => useRecentVisitsStore.getState().getVisits(userKey)
const record = (userKey: string, uid: string, visitedAt: number, name = `Name ${uid}`) =>
    useRecentVisitsStore
        .getState()
        .recordVisit(userKey, RECENT_VISIT_TYPES.SYSTEM, { uid, name, code: `C-${uid}` }, visitedAt)

describe('useRecentVisitsStore', () => {
    beforeEach(() => {
        localStorage.clear()
        useRecentVisitsStore.setState({ visitsByUser: {} })
    })

    it('records a visit with name, code and time, newest first', () => {
        record(USER, 'a', 1000)
        record(USER, 'b', 2000)

        expect(visitsOf(USER).system).toEqual([
            { uid: 'b', name: 'Name b', code: 'C-b', visitedAt: 2000 },
            { uid: 'a', name: 'Name a', code: 'C-a', visitedAt: 1000 },
        ])
        expect(visitsOf(USER).order).toEqual([])
        expect(visitsOf(USER).catalogueItem).toEqual([])
    })

    it('dedupes by uid, moving the revisited entry to the top with fresh data', () => {
        record(USER, 'a', 1000)
        record(USER, 'b', 2000)
        record(USER, 'a', 3000, 'Renamed')

        expect(visitsOf(USER).system.map(v => v.uid)).toEqual(['a', 'b'])
        expect(visitsOf(USER).system[0]).toMatchObject({ name: 'Renamed', visitedAt: 3000 })
    })

    it(`keeps only the latest ${RECENT_VISITS_CAP} entries per type`, () => {
        for (let i = 0; i < RECENT_VISITS_CAP + 3; i++) record(USER, `s${i}`, i)

        const uids = visitsOf(USER).system.map(v => v.uid)
        expect(uids).toHaveLength(RECENT_VISITS_CAP)
        expect(uids[0]).toBe(`s${RECENT_VISITS_CAP + 2}`)
        expect(uids).not.toContain('s0')
    })

    it('persists to localStorage under a per-user key', () => {
        record(USER, 'a', 1000)

        const raw = localStorage.getItem(getRecentVisitsStorageKey(USER))
        expect(JSON.parse(raw ?? '{}').system[0].uid).toBe('a')
        expect(localStorage.getItem(getRecentVisitsStorageKey(OTHER_USER))).toBeNull()
    })

    it('isolates users from each other', () => {
        record(USER, 'a', 1000)
        record(OTHER_USER, 'b', 2000)

        expect(visitsOf(USER).system.map(v => v.uid)).toEqual(['a'])
        expect(visitsOf(OTHER_USER).system.map(v => v.uid)).toEqual(['b'])
    })

    it('loads previously stored visits for a user', () => {
        record(USER, 'a', 1000)
        useRecentVisitsStore.setState({ visitsByUser: {} })

        useRecentVisitsStore.getState().load(USER)

        expect(visitsOf(USER).system.map(v => v.uid)).toEqual(['a'])
    })

    it('treats corrupted storage as empty and keeps only valid entries', () => {
        localStorage.setItem(getRecentVisitsStorageKey(USER), '{not json')
        useRecentVisitsStore.getState().load(USER)
        expect(visitsOf(USER).system).toEqual([])

        localStorage.setItem(
            getRecentVisitsStorageKey(USER),
            JSON.stringify({
                system: [{ uid: 'ok', name: 'Ok', visitedAt: 5 }, { uid: 1 }, 'junk'],
                order: 'not-an-array',
            }),
        )
        useRecentVisitsStore.getState().load(USER)
        expect(visitsOf(USER).system).toEqual([{ uid: 'ok', name: 'Ok', visitedAt: 5 }])
        expect(visitsOf(USER).order).toEqual([])
    })

    it('survives a throwing localStorage', () => {
        const setItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('QuotaExceeded')
        })
        const getItem = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('SecurityError')
        })

        expect(() => record(USER, 'a', 1000)).not.toThrow()
        record(USER, 'b', 2000)
        // falls back to the in-memory list instead of losing earlier visits
        expect(visitsOf(USER).system.map(v => v.uid)).toEqual(['b', 'a'])
        expect(() => useRecentVisitsStore.getState().load(USER)).not.toThrow()
        expect(visitsOf(USER).system.map(v => v.uid)).toEqual(['b', 'a'])

        setItem.mockRestore()
        getItem.mockRestore()
    })

    it('clears all visits of one user only', () => {
        record(USER, 'a', 1000)
        record(OTHER_USER, 'b', 2000)

        useRecentVisitsStore.getState().clear(USER)

        expect(visitsOf(USER).system).toEqual([])
        expect(localStorage.getItem(getRecentVisitsStorageKey(USER))).toBeNull()
        expect(visitsOf(OTHER_USER).system.map(v => v.uid)).toEqual(['b'])
    })

    it('returns empty lists for an unknown user', () => {
        expect(visitsOf('nobody')).toEqual({ system: [], order: [], catalogueItem: [] })
    })
})

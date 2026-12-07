import type { SystemDetail } from '@/types/responses/systems'

import { collectLoadedSubtreeUids, mergeLoadedSubtrees } from '../loadedSubtrees'

const sys = (uid: string, subSystems?: SystemDetail[]): SystemDetail =>
    ({ uid, name: uid, hasSubsystems: Boolean(subSystems), subSystems }) as SystemDetail

describe('collectLoadedSubtreeUids', () => {
    it('returns uids of nodes with loaded children, parents first', () => {
        const data = [sys('a', [sys('a1', [sys('a11')]), sys('a2', [])]), sys('b'), sys('c', [])]
        expect(collectLoadedSubtreeUids(data)).toEqual(['a', 'a1'])
    })

    it('returns [] for empty / undefined data', () => {
        expect(collectLoadedSubtreeUids(undefined)).toEqual([])
        expect(collectLoadedSubtreeUids([])).toEqual([])
    })
})

describe('mergeLoadedSubtrees', () => {
    it('re-attaches fresh subtrees (parents before children)', () => {
        const fresh = [sys('a'), sys('b')]
        const merged = mergeLoadedSubtrees(fresh, [
            { uid: 'a', subsystems: [sys('a1')] },
            { uid: 'a1', subsystems: [sys('a11')] },
        ])
        expect(merged[0].subSystems?.[0].uid).toBe('a1')
        expect(merged[0].subSystems?.[0].subSystems?.[0].uid).toBe('a11')
    })

    it('ignores subtrees whose parent is gone', () => {
        const merged = mergeLoadedSubtrees([sys('b')], [{ uid: 'a', subsystems: [sys('a1')] }])
        expect(merged.map(s => s.uid)).toEqual(['b'])
        expect(merged[0].subSystems ?? []).toEqual([])
    })
})

import { makeSystemDetail } from '@/testutils/factories/systemDetail'

import { getTreeNodeLockReason, isTreeNodeLocked } from '../treeNodePredicates'

const withChildren = (count: number) => ({
    ...makeSystemDetail().statistics,
    directSubsystemsCount: count,
})

const child = (overrides: Parameters<typeof makeSystemDetail>[0]) =>
    makeSystemDetail({ parentUid: 'parent', ...overrides })

describe('getTreeNodeLockReason', () => {
    it('locks a folder that has subsystems', () => {
        expect(
            getTreeNodeLockReason(child({ isTreeNode: true, statistics: withChildren(2) })),
        ).toBe('hasSubsystems')
    })

    it('locks a parentless root (always in the tree)', () => {
        expect(getTreeNodeLockReason(makeSystemDetail({ parentUid: null }))).toBe('root')
    })

    it('does not lock an empty child folder', () => {
        expect(
            getTreeNodeLockReason(child({ isTreeNode: true, statistics: withChildren(0) })),
        ).toBe(null)
    })

    it('does not lock a child leaf (turning it on is always allowed)', () => {
        expect(
            getTreeNodeLockReason(child({ isTreeNode: false, statistics: withChildren(3) })),
        ).toBe(null)
    })
})

describe('isTreeNodeLocked', () => {
    it('is true whenever there is a lock reason', () => {
        expect(isTreeNodeLocked(makeSystemDetail({ parentUid: null }))).toBe(true)
        expect(isTreeNodeLocked(child({ isTreeNode: true }))).toBe(false)
    })
})

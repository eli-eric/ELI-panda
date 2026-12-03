import { makeSystemDetail } from '@/testutils/factories/systemDetail'

import { isTreeNodeLocked } from '../treeNodePredicates'

const withChildren = (count: number) => ({
    ...makeSystemDetail().statistics,
    directSubsystemsCount: count,
})

describe('isTreeNodeLocked', () => {
    it('locks a folder that has subsystems', () => {
        expect(
            isTreeNodeLocked(makeSystemDetail({ isTreeNode: true, statistics: withChildren(2) })),
        ).toBe(true)
    })

    it('does not lock an empty folder', () => {
        expect(
            isTreeNodeLocked(makeSystemDetail({ isTreeNode: true, statistics: withChildren(0) })),
        ).toBe(false)
    })

    it('does not lock a leaf (turning it on is always allowed)', () => {
        expect(
            isTreeNodeLocked(makeSystemDetail({ isTreeNode: false, statistics: withChildren(3) })),
        ).toBe(false)
    })
})

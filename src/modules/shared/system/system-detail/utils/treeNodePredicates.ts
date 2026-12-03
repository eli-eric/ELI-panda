import type { SystemDetail } from '../types'

type TreeNodeState = Pick<SystemDetail, 'isTreeNode' | 'statistics'>

/** A folder with subsystems can't become a leaf — the API rejects it (400). */
export const isTreeNodeLocked = (system: TreeNodeState): boolean =>
    system.isTreeNode && system.statistics.directSubsystemsCount > 0

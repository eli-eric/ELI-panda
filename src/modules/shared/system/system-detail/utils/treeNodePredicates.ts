import type { SystemDetail } from '../types'

type TreeNodeState = Pick<SystemDetail, 'isTreeNode' | 'parentUid' | 'statistics'>

export type TreeNodeLockReason = 'root' | 'hasSubsystems'

/**
 * Why the folder flag can't be changed:
 * - `root` — parentless roots always show in the tree, the flag has no effect;
 * - `hasSubsystems` — a folder with subsystems can't become a leaf (the API rejects it, 400).
 */
export const getTreeNodeLockReason = (system: TreeNodeState): TreeNodeLockReason | null => {
    if (!system.parentUid) return 'root'
    if (system.isTreeNode && system.statistics.directSubsystemsCount > 0) return 'hasSubsystems'
    return null
}

export const isTreeNodeLocked = (system: TreeNodeState): boolean =>
    getTreeNodeLockReason(system) !== null

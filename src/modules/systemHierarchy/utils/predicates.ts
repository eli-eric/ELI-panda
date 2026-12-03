import { canCreateUnder } from '@/modules/shared/system/system-create/utils/systemLevelRules'
import type { SystemDetail } from '@/modules/shared/system/system-detail'
import { isSystemLevel, type SystemLevel } from '@/types/constants/systemLevel'

import type { HierarchyNode } from '../types'

type SystemCounts = Pick<SystemDetail, 'physicalItem' | 'statistics'>

export const hasPhysicalItem = (system: Pick<SystemDetail, 'physicalItem'>) => !!system.physicalItem
export const hasSpareParts = (system: SystemCounts) => system.statistics.sparePartsCount > 0
export const hasSpareFor = (system: SystemCounts) => system.statistics.sparesForCount > 0

/** Child folders OR end systems directly under it — either blocks "convert to leaf". */
export const hasTreeNodeSubsystems = (node: Pick<HierarchyNode, 'children' | 'hasLeafChildren'>) =>
    node.children.length > 0 || node.hasLeafChildren

/**
 * Tree nodes that may become a leaf: not a parentless root (roots always stay in the
 * tree) and no subsystems. Built from the UNFILTERED tree — search drops children.
 */
export const collectConvertibleToLeafUids = (nodes: HierarchyNode[]): ReadonlySet<string> => {
    const uids = new Set<string>()
    const visit = (node: HierarchyNode, isRoot: boolean) => {
        if (!isRoot && !hasTreeNodeSubsystems(node)) uids.add(node.uid)
        node.children.forEach(child => visit(child, false))
    }
    nodes.forEach(node => visit(node, true))
    return uids
}

export const collectTreeNodeUids = (nodes: HierarchyNode[]): ReadonlySet<string> => {
    const uids = new Set<string>()
    const visit = (node: HierarchyNode) => {
        uids.add(node.uid)
        node.children.forEach(visit)
    }
    nodes.forEach(visit)
    return uids
}

interface GraphNodeFlagContext {
    isHierarchyReady: boolean
    treeNodeUids: ReadonlySet<string>
    convertibleToLeafUids: ReadonlySet<string>
}

/**
 * Folder/leaf actions for a graph node. The graph API carries no `isTreeNode`, parent
 * or child count, so membership in the hierarchy tree decides: in the tree = folder,
 * root or has subsystems (leaf only if `convertibleToLeafUids` says so); not in the
 * tree = end system (may become a folder). Unknown while the tree loads or refetches.
 */
export const getGraphNodeFlagState = (uid: string, context: GraphNodeFlagContext) => {
    if (!context.isHierarchyReady) {
        return { isKnown: false, canConvertToFolder: false, canConvertToLeaf: false }
    }
    const isInTree = context.treeNodeUids.has(uid)
    return {
        isKnown: true,
        canConvertToFolder: !isInTree,
        canConvertToLeaf: isInTree && context.convertibleToLeafUids.has(uid),
    }
}

/** A leaves-list row (loosely typed level) can take children under the level rules. */
export const canCreateUnderLeaf = (leaf: { systemLevel?: string | null }) =>
    isSystemLevel(leaf.systemLevel) && canCreateUnder(leaf.systemLevel)

interface EmptyFolderCreateContext {
    canEdit: boolean
    parentLevel: SystemLevel | null | undefined
    // search / filters may be hiding subsystems that exist — not an empty folder
    hasNarrowedQuery: boolean
    // direct-only hides deeper subsystems
    directOnly: boolean
    leavesCount: number
    hasChildFolders: boolean
}

/** "Create subsystem" in the empty leaves panel: only for a truly empty folder. */
export const canOfferCreateInEmptyFolder = ({
    canEdit,
    parentLevel,
    hasNarrowedQuery,
    directOnly,
    leavesCount,
    hasChildFolders,
}: EmptyFolderCreateContext) =>
    canEdit &&
    !hasNarrowedQuery &&
    !directOnly &&
    leavesCount === 0 &&
    !hasChildFolders &&
    !!parentLevel &&
    canCreateUnder(parentLevel)

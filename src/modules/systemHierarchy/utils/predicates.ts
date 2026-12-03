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

/** A leaves-list row (loosely typed level) can take children under the level rules. */
export const canCreateUnderLeaf = (leaf: { systemLevel?: string | null }) =>
    isSystemLevel(leaf.systemLevel) && canCreateUnder(leaf.systemLevel)

interface EmptyFolderCreateContext {
    canEdit: boolean
    parentLevel: SystemLevel | null | undefined
    // search / filters may be hiding subsystems that exist — not an empty folder
    hasNarrowedQuery: boolean
}

export const canOfferCreateInEmptyFolder = ({
    canEdit,
    parentLevel,
    hasNarrowedQuery,
}: EmptyFolderCreateContext) =>
    canEdit && !hasNarrowedQuery && !!parentLevel && canCreateUnder(parentLevel)

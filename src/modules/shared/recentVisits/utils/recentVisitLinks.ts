import { getCatalogueExplorerItemPath } from '@/modules/catalogueExplorer/utils/catalogueLinks'
import { getSystemHierarchyDetailPath } from '@/modules/systemHierarchy/utils/hierarchyLinks'
import { PATH } from '@/types/constants/paths'

import type { RecentVisitType } from '../types'
import { RECENT_VISIT_TYPES } from '../types'

export const getOrderDetailPath = (uid: string): string =>
    `${PATH.ORDER}/${encodeURIComponent(uid)}`

const PATH_BUILDERS: Record<RecentVisitType, (uid: string) => string> = {
    [RECENT_VISIT_TYPES.SYSTEM]: getSystemHierarchyDetailPath,
    [RECENT_VISIT_TYPES.ORDER]: getOrderDetailPath,
    [RECENT_VISIT_TYPES.CATALOGUE_ITEM]: getCatalogueExplorerItemPath,
}

/** Deep link that re-opens the detail of a recently visited entity. */
export const getRecentVisitPath = (type: RecentVisitType, uid: string): string =>
    PATH_BUILDERS[type](uid)

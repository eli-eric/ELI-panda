import { PATH } from '@/types/constants/paths'

import { CATALOGUE_ITEM_TABS } from '../types/constants'

/**
 * Builds a deep link to the Catalogue Explorer with the given item opened in
 * detail view (mirrors useCatalogueNavigation.selectItem). No category needed —
 * the middle panel shows the item detail whenever ?item is set.
 */
export const getCatalogueExplorerItemPath = (uid: string): string =>
    `${PATH.CATALOGUE_EXPLORER}?item=${encodeURIComponent(uid)}&tab=${CATALOGUE_ITEM_TABS.DETAIL}`

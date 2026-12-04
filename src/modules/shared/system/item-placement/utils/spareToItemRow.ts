import type { SpareSystemRef } from '@/modules/shared/system/system-detail/types'

import type { PhysicalItemRow } from '../api/placement.types'

/** A spare relation row (Spare Parts tab) as the pre-selected item of the Replace dialog. */
export const spareToItemRow = (spare: SpareSystemRef): PhysicalItemRow | null => {
    const item = spare.physicalItem
    if (!item?.uid) return null
    return {
        uid: item.uid,
        eun: item.eun,
        serialNumber: null,
        catalogueItem: item.catalogueItem
            ? {
                  uid: item.catalogueItem.uid,
                  name: '',
                  catalogueNumber: item.catalogueItem.catalogueNumber,
              }
            : null,
        itemUsage: item.itemUsage ? { uid: item.itemUsage.uid, name: item.itemUsage.name } : null,
        conditionStatus: null,
        isDelivered: true,
        holder: {
            uid: spare.uid,
            name: spare.name,
            systemCode: spare.systemCode,
            parentPath: spare.parentPath.map(({ uid, name }) => ({ uid, name })),
        },
        inContainer: null,
    }
}

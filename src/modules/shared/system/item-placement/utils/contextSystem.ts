import type { SystemDetail } from '@/modules/shared/system/system-detail/types'

import type { PlacementContextSystem, PlacementMode } from '../types'

export const toPlacementContextSystem = (detail: SystemDetail): PlacementContextSystem => {
    const item = detail.physicalItem
    return {
        uid: detail.uid,
        name: detail.name,
        systemCode: detail.systemCode,
        parentPath: (detail.parentPath ?? []).map(({ uid, name }) => ({ uid, name })),
        childrenCount: detail.statistics?.directSubsystemsCount ?? 0,
        lastUpdateTime: detail.lastUpdateTime,
        item: item
            ? {
                  uid: item.uid,
                  eun: item.eun,
                  catalogueName: item.catalogueItem?.name ?? item.name ?? null,
                  itemUsage: item.itemUsage,
                  conditionStatus: item.conditionStatus,
              }
            : null,
    }
}

/** Move / Replace need an item in this system, Add an empty one — the system decides. */
export const resolvePlacementMode = (requested: PlacementMode, hasItem: boolean): PlacementMode => {
    if (!hasItem) return 'add'
    return requested === 'add' ? 'replace' : requested
}

import {
    ITEM_CONDITION,
    ITEM_CONDITION_OPTION,
    ITEM_USAGE,
    ITEM_USAGE_OPTION,
} from '@/modules/systems/types/constants'

import type { CodebookRef, DisplacedTarget } from '../api/placement.types'
import type { DestinationKind, ItemFieldValues } from '../types'

/** Where an item ends up, as far as its usage/condition presets are concerned. */
export type PresetTarget = 'SYSTEM' | 'STOCK' | 'TRASH'

const STOCK_OR_SPARE_USAGES: ReadonlySet<string> = new Set([
    ITEM_USAGE.STOCK_ITEM,
    ITEM_USAGE.SPARE_PART,
])

export const isStockOrSpareUsage = (usage: CodebookRef | null | undefined): boolean =>
    !!usage && STOCK_OR_SPARE_USAGES.has(usage.uid)

export const destinationPresetTarget = (kind: DestinationKind): PresetTarget =>
    kind === 'STOCK' || kind === 'TRASH' ? kind : 'SYSTEM'

export const displacedPresetTarget = (to: DisplacedTarget): PresetTarget =>
    to === 'STOCK' || to === 'TRASH' ? to : 'SYSTEM'

/**
 * Usage/condition pre-filled by destination (always editable afterwards):
 * regular system → In System Part (only when currently Stock/Spare), Stock → Stock Item,
 * Trash → condition Damaged.
 */
export const getItemPresets = (
    target: PresetTarget,
    current: ItemFieldValues,
    damagedCondition: CodebookRef | null,
): ItemFieldValues => {
    switch (target) {
        case 'STOCK':
            return { ...current, itemUsage: { ...ITEM_USAGE_OPTION.STOCK_ITEM } }
        case 'TRASH':
            return { ...current, conditionStatus: damagedCondition ?? current.conditionStatus }
        default:
            return isStockOrSpareUsage(current.itemUsage)
                ? { ...current, itemUsage: { ...ITEM_USAGE_OPTION.IN_SYSTEM_PART } }
                : current
    }
}

const DAMAGED_NAME = /^damaged$/i

/**
 * The "Damaged" condition: the seeded uid, else an exact name match (never "Small damage").
 * While the codebook is not loaded yet the seeded value is used as is.
 */
export const findDamagedCondition = (
    options: ReadonlyArray<CodebookRef> | undefined,
): CodebookRef | null => {
    if (!options) return { ...ITEM_CONDITION_OPTION.DAMAGED }
    return (
        options.find(option => option.uid === ITEM_CONDITION.DAMAGED) ??
        options.find(option => DAMAGED_NAME.test(option.name.trim())) ??
        null
    )
}

import { useCallback } from 'react'
import { useFormContext } from 'react-hook-form'

import { getAllowedChildSystemLevels } from '@/modules/shared/system/system-create/utils/systemLevelRules'
import { SystemLevel } from '@/types/constants/systemLevel'

import type {
    CodebookRef,
    DefaultSystems,
    DisplacedTarget,
    PhysicalItemRow,
} from '../api/placement.types'
import type {
    DestinationKind,
    ItemFieldValues,
    PickedSystem,
    PlacementContextSystem,
    PlacementFormValues,
} from '../types'
import { getDefaultDisplacedTo, getDisplacedOptions } from '../utils/placementOptions'
import { isOccupied } from '../utils/placementPredicates'
import {
    destinationPresetTarget,
    displacedPresetTarget,
    getItemPresets,
} from '../utils/placementPresets'

export interface PlacementActionsContext {
    system: PlacementContextSystem
    defaults: DefaultSystems | null
    damagedCondition: CodebookRef | null
}

const fieldsOf = (item: Partial<ItemFieldValues> | null | undefined): ItemFieldValues => ({
    itemUsage: item?.itemUsage ?? null,
    conditionStatus: item?.conditionStatus ?? null,
})

/** First non-Trash level allowed under the parent (Trash is never picked implicitly). */
export const getDefaultChildLevel = (parentLevel: SystemLevel | null): SystemLevel | null => {
    if (!parentLevel) return null
    const levels = getAllowedChildSystemLevels(parentLevel)
    return levels.find(level => level !== SystemLevel.Trash) ?? levels[0] ?? null
}

/**
 * Every Options-step change that drives other fields (presets, displaced defaults, the
 * "source afterwards" guard) lives here as a callback — no syncing effects.
 */
export const usePlacementFormActions = ({
    system,
    defaults,
    damagedCondition,
}: PlacementActionsContext) => {
    const { getValues, setValue } = useFormContext<PlacementFormValues>()
    const set = useCallback(
        <K extends keyof PlacementFormValues>(key: K, value: PlacementFormValues[K]) =>
            setValue(key as never, value as never, { shouldDirty: true }),
        [setValue],
    )

    // presets always start from the item's CURRENT values, so switching back and forth never compounds
    const placedItemCurrent = useCallback((): ItemFieldValues => {
        const values = getValues()
        return fieldsOf(values.mode === 'move' ? system.item : values.incomingItem)
    }, [getValues, system.item])

    const displacedItemCurrent = useCallback((): ItemFieldValues => {
        const values = getValues()
        return fieldsOf(values.mode === 'move' ? values.destinationSystem?.item : system.item)
    }, [getValues, system.item])

    const changeDisplacedTo = useCallback(
        (to: DisplacedTarget | null) => {
            set('displacedTo', to)
            if (to !== 'SYSTEM') set('displacedSystem', null)
            if (to === 'SWAP') set('sourceAfter', 'KEEP')
            if (to) {
                set(
                    'displacedItem',
                    getItemPresets(
                        displacedPresetTarget(to),
                        displacedItemCurrent(),
                        damagedCondition,
                    ),
                )
            }
        },
        [set, displacedItemCurrent, damagedCondition],
    )

    const resetDisplacedToDefault = useCallback(
        (incoming: PhysicalItemRow | null) => {
            const { mode } = getValues()
            changeDisplacedTo(
                getDefaultDisplacedTo(getDisplacedOptions({ mode, defaults, incoming })),
            )
        },
        [getValues, changeDisplacedTo, defaults],
    )

    const changeDestinationKind = useCallback(
        (kind: DestinationKind) => {
            set('destinationKind', kind)
            set(
                'item',
                getItemPresets(
                    destinationPresetTarget(kind),
                    placedItemCurrent(),
                    damagedCondition,
                ),
            )
            if (kind !== 'EXISTING') changeDisplacedTo(null)
            else if (getValues().destinationSystem && isOccupied(getValues().destinationSystem!)) {
                resetDisplacedToDefault(null)
            }
        },
        [
            set,
            placedItemCurrent,
            damagedCondition,
            changeDisplacedTo,
            getValues,
            resetDisplacedToDefault,
        ],
    )

    const changeDestinationSystem = useCallback(
        (target: PickedSystem | null) => {
            set('destinationSystem', target)
            if (target && isOccupied(target)) resetDisplacedToDefault(null)
            else changeDisplacedTo(null)
        },
        [set, resetDisplacedToDefault, changeDisplacedTo],
    )

    const changeNewSystemParent = useCallback(
        (parent: PickedSystem | null) => {
            const { newSystem } = getValues()
            set('newSystem', {
                ...newSystem,
                parent,
                systemLevel: getDefaultChildLevel(parent?.systemLevel ?? null),
                name: newSystem.name || system.item?.catalogueName || '',
                // pre-filled from the parent (still editable / clearable); unknown → inherit
                location: parent?.location ?? undefined,
            })
        },
        [getValues, set, system.item],
    )

    const changeIncomingItem = useCallback(
        (incoming: PhysicalItemRow | null) => {
            set('incomingItem', incoming)
            set('sourceAfter', 'KEEP')
            set('item', getItemPresets('SYSTEM', fieldsOf(incoming), damagedCondition))
            if (getValues().mode === 'replace') resetDisplacedToDefault(incoming)
        },
        [set, damagedCondition, getValues, resetDisplacedToDefault],
    )

    const setDisplacedSystem = useCallback(
        (target: PickedSystem | null) => set('displacedSystem', target),
        [set],
    )
    const setSourceAfter = useCallback(
        (after: PlacementFormValues['sourceAfter']) => set('sourceAfter', after),
        [set],
    )

    return {
        setDisplacedSystem,
        setSourceAfter,
        changeDestinationKind,
        changeDestinationSystem,
        changeNewSystemParent,
        changeDisplacedTo,
        changeIncomingItem,
    }
}

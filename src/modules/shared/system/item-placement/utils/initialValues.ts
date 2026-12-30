import type { CodebookRef, DefaultSystems, PhysicalItemRow } from '../api/placement.types'
import type {
    ItemFieldValues,
    PlacementContextSystem,
    PlacementFormValues,
    PlacementMode,
} from '../types'
import { getDefaultDisplacedTo, getDisplacedOptions } from './placementOptions'
import { displacedPresetTarget, getItemPresets } from './placementPresets'

const EMPTY_FIELDS: ItemFieldValues = { itemUsage: null, conditionStatus: null }

const fieldsOf = (item: Partial<ItemFieldValues> | null | undefined): ItemFieldValues => ({
    itemUsage: item?.itemUsage ?? null,
    conditionStatus: item?.conditionStatus ?? null,
})

interface InitialValuesInput {
    mode: PlacementMode
    system: PlacementContextSystem
    defaults: DefaultSystems | null
    damagedCondition: CodebookRef | null
    preselectedItem?: PhysicalItemRow | null
}

/** Form state when the dialog opens (Replace: current item → Stock by default). */
export const buildInitialValues = ({
    mode,
    system,
    defaults,
    damagedCondition,
    preselectedItem = null,
}: InitialValuesInput): PlacementFormValues => {
    const incoming = mode === 'move' ? null : preselectedItem
    const displacedTo =
        mode === 'replace'
            ? getDefaultDisplacedTo(getDisplacedOptions({ mode, defaults, incoming }))
            : null
    const item =
        mode === 'move'
            ? fieldsOf(system.item)
            : incoming
              ? getItemPresets('SYSTEM', fieldsOf(incoming), damagedCondition)
              : EMPTY_FIELDS
    const displacedItem = displacedTo
        ? getItemPresets(
              displacedPresetTarget(displacedTo),
              fieldsOf(system.item),
              damagedCondition,
          )
        : EMPTY_FIELDS

    return {
        mode,
        destinationKind: null,
        destinationSystem: null,
        newSystem: { parent: null, name: '', systemLevel: null, location: undefined },
        incomingItem: incoming,
        item,
        displacedTo,
        displacedSystem: null,
        displacedItem,
        sourceAfter: 'KEEP',
    }
}

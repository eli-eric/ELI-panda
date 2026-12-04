import type {
    ContainerKind,
    DefaultSystems,
    DisplacedTarget,
    PhysicalItemRow,
    SourceAfterMove,
} from '../api/placement.types'
import type { DestinationKind, PlacementFormValues, PlacementMode } from '../types'
import { isContainerConfigured, isOccupied } from './placementPredicates'

export type OptionDisabledReason =
    | 'notConfigured'
    | 'alreadyThere'
    | 'swapIntoContainer'
    | 'noPreviousSystem'
    | 'hasChildren'
    | 'loading'
    | 'receivesSwappedItem'
    | 'containerSubsystem'

export interface PlacementOption<V extends string> {
    value: V
    disabledReason: OptionDisabledReason | null
}

const containerReason = (
    kind: ContainerKind,
    defaults: DefaultSystems | null | undefined,
    currentContainer?: ContainerKind | null,
): OptionDisabledReason | null => {
    if (!isContainerConfigured(defaults, kind)) return 'notConfigured'
    return currentContainer === kind ? 'alreadyThere' : null
}

export const getDestinationOptions = ({
    defaults,
    currentContainer,
}: {
    defaults: DefaultSystems | null | undefined
    currentContainer: ContainerKind | null
}): PlacementOption<DestinationKind>[] => [
    { value: 'EXISTING', disabledReason: null },
    { value: 'NEW', disabledReason: null },
    { value: 'STOCK', disabledReason: containerReason('STOCK', defaults, currentContainer) },
    { value: 'TRASH', disabledReason: containerReason('TRASH', defaults, currentContainer) },
]

const DISPLACED_ORDER: Record<'move' | 'replace', DisplacedTarget[]> = {
    move: ['SWAP', 'STOCK', 'TRASH', 'SYSTEM'],
    replace: ['STOCK', 'TRASH', 'SWAP', 'SYSTEM'],
}

const displacedReason = (
    target: DisplacedTarget,
    mode: PlacementMode,
    defaults: DefaultSystems | null | undefined,
    incoming: PhysicalItemRow | null,
): OptionDisabledReason | null => {
    if (target === 'STOCK' || target === 'TRASH') return containerReason(target, defaults)
    // Replace + swap: the old item would land in a per-item Stock/Trash subsystem
    if (target === 'SWAP' && mode === 'replace' && incoming) {
        if (!incoming.holder) return 'noPreviousSystem'
        if (incoming.inContainer) return 'swapIntoContainer'
    }
    return null
}

/** "Item currently in X goes to" — Move into an occupied system, or the replaced item. */
export const getDisplacedOptions = ({
    mode,
    defaults,
    incoming,
}: {
    mode: PlacementMode
    defaults: DefaultSystems | null | undefined
    incoming: PhysicalItemRow | null
}): PlacementOption<DisplacedTarget>[] =>
    DISPLACED_ORDER[mode === 'move' ? 'move' : 'replace'].map(value => ({
        value,
        disabledReason: displacedReason(value, mode, defaults, incoming),
    }))

const DISPLACED_DEFAULT_ORDER: DisplacedTarget[] = ['STOCK', 'SWAP']

/**
 * Stock by default (grill #5), else Swap; never Trash or another system — without either
 * the user has to choose (null).
 */
export const getDefaultDisplacedTo = (
    options: PlacementOption<DisplacedTarget>[],
): DisplacedTarget | null =>
    DISPLACED_DEFAULT_ORDER.find(target =>
        options.some(option => option.value === target && option.disabledReason === null),
    ) ?? null

const deleteReason = ({
    childrenCount,
    inContainer,
    displacedTo,
}: SourceAfterInput): OptionDisabledReason | null => {
    if (inContainer) return 'containerSubsystem'
    if (displacedTo === 'SWAP') return 'receivesSwappedItem'
    if (childrenCount === null) return 'loading'
    return childrenCount > 0 ? 'hasChildren' : null
}

interface SourceAfterInput {
    /** direct subsystems of the system the item leaves; null while unknown */
    childrenCount: number | null
    /** emptied Stock/Trash subsystems are soft-deleted by the API automatically */
    inContainer: ContainerKind | null
    displacedTo: DisplacedTarget | null
}

/** "This system afterwards": keep empty (default) or delete. */
export const getSourceAfterOptions = (
    input: SourceAfterInput,
): PlacementOption<SourceAfterMove>[] => [
    { value: 'KEEP', disabledReason: null },
    { value: 'DELETE', disabledReason: deleteReason(input) },
]

/** The destination already holds an item that has to go somewhere. */
export const needsDisplaced = (values: PlacementFormValues): boolean => {
    if (values.mode === 'replace') return true
    if (values.mode === 'add') return false
    return (
        values.destinationKind === 'EXISTING' &&
        !!values.destinationSystem &&
        isOccupied(values.destinationSystem)
    )
}

const isDestinationComplete = (values: PlacementFormValues): boolean => {
    switch (values.destinationKind) {
        case 'EXISTING':
            return !!values.destinationSystem
        case 'NEW':
            return (
                !!values.newSystem.parent &&
                values.newSystem.name.trim() !== '' &&
                !!values.newSystem.systemLevel
            )
        case 'STOCK':
        case 'TRASH':
            return true
        default:
            return false
    }
}

const isDisplacedComplete = (values: PlacementFormValues): boolean => {
    if (!needsDisplaced(values)) return true
    if (!values.displacedTo) return false
    return values.displacedTo !== 'SYSTEM' || !!values.displacedSystem
}

export const isOptionsStepValid = (values: PlacementFormValues): boolean => {
    const hasTarget = values.mode === 'move' ? isDestinationComplete(values) : !!values.incomingItem
    return hasTarget && isDisplacedComplete(values)
}

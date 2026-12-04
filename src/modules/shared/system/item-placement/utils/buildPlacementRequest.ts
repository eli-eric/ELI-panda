import type {
    PlacementDestination,
    PlacementDisplaced,
    PlacementItemFields,
    PlacementRequest,
    SourceAfterMove,
} from '../api/placement.types'
import type { ItemFieldValues, PlacementContextSystem, PlacementFormValues } from '../types'
import { needsDisplaced } from './placementOptions'

/** Concurrency tokens (`lastUpdateTime`) keyed by system uid. */
export type SystemTokens = Readonly<Record<string, string | null | undefined>>

const EMPTY_FIELDS: ItemFieldValues = { itemUsage: null, conditionStatus: null }

const changedRef = (current: { uid: string } | null | undefined, next: { uid: string } | null) =>
    next && next.uid !== current?.uid ? { uid: next.uid } : undefined

/** Item fields to send: only values that differ from the item's current ones (null = untouched). */
export const diffItemFields = (
    current: Partial<ItemFieldValues> | null | undefined,
    next: ItemFieldValues,
): PlacementItemFields | undefined => {
    const itemUsage = changedRef(current?.itemUsage, next.itemUsage)
    const conditionStatus = changedRef(current?.conditionStatus, next.conditionStatus)
    if (!itemUsage && !conditionStatus) return undefined
    return { ...(itemUsage && { itemUsage }), ...(conditionStatus && { conditionStatus }) }
}

/** The system the placed item leaves: this one for Move, the incoming item's holder otherwise. */
export const getSourceSystemUid = (
    values: PlacementFormValues,
    system: PlacementContextSystem,
): string | null =>
    values.mode === 'move' ? system.uid : (values.incomingItem?.holder?.uid ?? null)

const getDestinationSystemUid = (values: PlacementFormValues, system: PlacementContextSystem) => {
    if (values.mode !== 'move') return system.uid
    return values.destinationKind === 'EXISTING' ? (values.destinationSystem?.uid ?? null) : null
}

const getDisplacedSystemUid = (values: PlacementFormValues) =>
    needsDisplaced(values) && values.displacedTo === 'SYSTEM'
        ? (values.displacedSystem?.uid ?? null)
        : null

/** Existing systems whose concurrency token goes into the request. */
export const getTokenSystemUids = (
    values: PlacementFormValues,
    system: PlacementContextSystem,
): string[] =>
    [
        getSourceSystemUid(values, system),
        getDestinationSystemUid(values, system),
        getDisplacedSystemUid(values),
    ].filter((uid): uid is string => !!uid)

const buildDestination = (
    values: PlacementFormValues,
    system: PlacementContextSystem,
    tokens: SystemTokens,
): PlacementDestination => {
    if (values.mode !== 'move')
        return { systemUid: system.uid, lastUpdateTime: tokens[system.uid] ?? null }
    switch (values.destinationKind) {
        case 'STOCK':
        case 'TRASH':
            return { container: values.destinationKind }
        case 'NEW': {
            const { parent, name, systemLevel, location } = values.newSystem
            if (!parent || !systemLevel) throw new Error('New system needs a parent and a level')
            // empty name / untouched location → omitted, the API defaults apply
            const trimmedName = name.trim()
            return {
                newSystem: {
                    parentUid: parent.uid,
                    ...(trimmedName && { name: trimmedName }),
                    systemLevel,
                    ...(location !== undefined && {
                        location: location ? { uid: location.uid } : null,
                    }),
                },
            }
        }
        case 'EXISTING': {
            const uid = values.destinationSystem?.uid
            if (!uid) throw new Error('No destination system selected')
            return { systemUid: uid, lastUpdateTime: tokens[uid] ?? null }
        }
        default:
            throw new Error('No destination selected')
    }
}

const getDisplacedCurrent = (values: PlacementFormValues, system: PlacementContextSystem) =>
    values.mode === 'move' ? values.destinationSystem?.item : system.item

const buildDisplaced = (
    values: PlacementFormValues,
    system: PlacementContextSystem,
    tokens: SystemTokens,
): PlacementDisplaced | undefined => {
    if (!needsDisplaced(values)) return undefined
    const current = getDisplacedCurrent(values, system)
    if (!current || !values.displacedTo) throw new Error('Displaced item options are incomplete')
    const targetUid = getDisplacedSystemUid(values)
    const item = diffItemFields(current, values.displacedItem)
    return {
        expectedItemUid: current.uid,
        to: values.displacedTo,
        ...(targetUid && { systemUid: targetUid, lastUpdateTime: tokens[targetUid] ?? null }),
        ...(item && { item }),
    }
}

// Swap puts the displaced item into the source; a container subsystem is removed by the API.
const resolveAfterMove = (values: PlacementFormValues): SourceAfterMove => {
    if (needsDisplaced(values) && values.displacedTo === 'SWAP') return 'KEEP'
    if (values.mode !== 'move' && values.incomingItem?.inContainer) return 'KEEP'
    return values.sourceAfter
}

const getPlacedItem = (values: PlacementFormValues, system: PlacementContextSystem) =>
    values.mode === 'move' ? system.item : values.incomingItem

/** Form values + cached tokens → `POST /physical-item/{itemUid}/placement` body. */
export const buildPlacementRequest = (
    values: PlacementFormValues,
    system: PlacementContextSystem,
    tokens: SystemTokens,
): { itemUid: string; request: PlacementRequest } => {
    const placed = getPlacedItem(values, system)
    const sourceUid = getSourceSystemUid(values, system)
    if (!placed) throw new Error('No item to place')

    const item = diffItemFields(placed ?? EMPTY_FIELDS, values.item)
    const displaced = buildDisplaced(values, system, tokens)
    const request: PlacementRequest = {
        // null only for an item without a holder (legacy data)
        source: sourceUid
            ? {
                  systemUid: sourceUid,
                  lastUpdateTime: tokens[sourceUid] ?? null,
                  afterMove: resolveAfterMove(values),
              }
            : null,
        destination: buildDestination(values, system, tokens),
        ...(item && { item }),
        ...(displaced && { displaced }),
    }
    return { itemUid: placed.uid, request }
}

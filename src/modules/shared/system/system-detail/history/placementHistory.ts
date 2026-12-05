import type {
    FieldChangeEntry,
    HistoryResponse,
    PlacementCounterpartSnapshot,
    PlacementItemSnapshot,
} from './types'
import { HISTORY_TYPE } from './types'

// Placement audit (POST /physical-item/{uid}/placement) on every touched system:
//   { field: 'physicalItem', oldValue: item that left | null, newValue: item that came in | null,
//     counterpart: { uid, name, systemCode } }   — the system it came from / went to.
// Parsing is tolerant: `direction`/`item` and a counterpart nested in the snapshot
// (`counterpart` / `system`) are accepted too, until the API shape is final.
export const PLACEMENT_HISTORY_FIELD = 'physicalItem'

export interface PlacementHistoryChange {
    direction: 'IN' | 'OUT'
    item: PlacementItemSnapshot
    counterpart: PlacementCounterpartSnapshot | null
}

type Loose = Record<string, unknown>

const asObject = (value: unknown): Loose | null =>
    value && typeof value === 'object' && !Array.isArray(value) ? (value as Loose) : null

const toItem = (value: unknown): PlacementItemSnapshot | null => {
    const raw = asObject(value)
    if (!raw || typeof raw.uid !== 'string') return null
    return {
        uid: raw.uid,
        eun: typeof raw.eun === 'string' ? raw.eun : null,
        catalogueName: typeof raw.catalogueName === 'string' ? raw.catalogueName : null,
        ...(typeof raw.name === 'string' && { name: raw.name }),
        ...(typeof raw.serialNumber === 'string' && { serialNumber: raw.serialNumber }),
    }
}

const toCounterpart = (value: unknown): PlacementCounterpartSnapshot | null => {
    const raw = asObject(value)
    if (!raw || typeof raw.uid !== 'string') return null
    return {
        uid: raw.uid,
        // never show a uid to the user — the code (if any) is appended by the renderer
        name: typeof raw.name === 'string' ? raw.name : '',
        systemCode: typeof raw.systemCode === 'string' ? raw.systemCode : null,
        ...(isContainerKind(raw.container) && { container: raw.container }),
    }
}

const isContainerKind = (value: unknown): value is 'STOCK' | 'TRASH' =>
    value === 'STOCK' || value === 'TRASH'

const resolveDirection = (entry: FieldChangeEntry, raw: Loose): 'IN' | 'OUT' | null => {
    if (raw.direction === 'IN' || raw.direction === 'OUT') return raw.direction
    if (entry.newValue) return 'IN'
    return entry.oldValue ? 'OUT' : null
}

export const isPlacementChange = (entry: FieldChangeEntry): boolean =>
    entry.field === PLACEMENT_HISTORY_FIELD

export const parsePlacementChange = (entry: FieldChangeEntry): PlacementHistoryChange | null => {
    if (!isPlacementChange(entry)) return null
    const raw = entry as unknown as Loose
    const direction = resolveDirection(entry, raw)
    if (!direction) return null
    const snapshot = raw.item ?? (direction === 'IN' ? entry.newValue : entry.oldValue)
    const item = toItem(snapshot)
    if (!item) return null
    const nested = asObject(snapshot)
    const counterpart = toCounterpart(raw.counterpart ?? nested?.counterpart ?? nested?.system)
    return { direction, item, counterpart }
}

export const hasPlacementChange = (historyItem: Pick<HistoryResponse, 'changes'>): boolean =>
    !!historyItem.changes?.some(isPlacementChange)

/** "Item moves" filter: legacy item-move entries and placement audits. */
export const isItemMoveHistoryEntry = (
    historyItem: Pick<HistoryResponse, 'historyType' | 'changes'>,
): boolean => historyItem.historyType === HISTORY_TYPE.ITEM_MOVE || hasPlacementChange(historyItem)

/** Badge / icon type: a placement audit reads as an item move whatever the API labels it. */
export const getEffectiveHistoryType = (
    historyItem: Pick<HistoryResponse, 'historyType' | 'changes'>,
): HISTORY_TYPE =>
    hasPlacementChange(historyItem) ? HISTORY_TYPE.ITEM_MOVE : historyItem.historyType

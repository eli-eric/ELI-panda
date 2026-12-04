export enum HISTORY_TYPE {
    GENERAL = 'GENERAL',
    ITEM = 'ITEM',
    MOVE = 'MOVE',
    ITEM_MOVE = 'ITEM_MOVE',
}

export type FieldChangeType =
    | 'string'
    | 'number'
    | 'boolean'
    | 'date'
    | 'codebook'
    | 'codebookList'
    | 'relationship'
    | 'physicalItem'

export type CodebookSnapshot = {
    uid: string
    name: string
    code?: string
}

// `relationship` entries: the OTHER system, direction from the audited system's view
export type RelationshipSnapshot = {
    uid: string
    name: string
    direction: 'outbound' | 'inbound'
}

// `physicalItem` (placement) entries: the item that came in (newValue) / left (oldValue).
// Not part of ChangeValue — read through parsePlacementChange (tolerant of the raw shape).
export type PlacementItemSnapshot = {
    uid: string
    eun: string | null
    catalogueName: string | null
    name?: string | null
    serialNumber?: string | null
}

// the other side of a placement: where the item came from / went to
export type PlacementCounterpartSnapshot = {
    uid: string
    name: string
    systemCode: string | null
    /** set when the counterpart is a per-item Stock / Trash subsystem (soft-deleted later) */
    container?: 'STOCK' | 'TRASH'
}

export type ChangeValue =
    string | number | boolean | CodebookSnapshot | CodebookSnapshot[] | RelationshipSnapshot

export type ChangeEntryEntity = {
    type: 'category' | 'group' | 'property' | 'physicalProperty'
    uid: string
    name: string
}

export type FieldChangeEntry = {
    field: string
    type: FieldChangeType
    oldValue: ChangeValue | null
    newValue: ChangeValue | null
    /**
     * Entity context for nested-entity audit (category groups/properties — post #410).
     * Absent for legacy flat audit (item / system).
     */
    entity?: ChangeEntryEntity
    /** `physicalItem` (placement) entries only: the counterpart system of the move */
    counterpart?: PlacementCounterpartSnapshot | null
}

export type HistoryResponse = {
    uid: string
    // shared by every audit row written by one placement command
    operationId?: string | null
    changedAt: string
    changedBy: string
    historyType: HISTORY_TYPE
    action: string
    detail: {
        systemUid: string
        systemName: string
        direction: 'IN' | 'OUT'
    }
    changes?: FieldChangeEntry[]
    // the change was made by someone not responsible for the system (soft lock confirmed)
    outsideResponsibility?: boolean
}

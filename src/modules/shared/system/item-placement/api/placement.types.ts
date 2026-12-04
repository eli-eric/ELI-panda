// REST contract for physical item placement (eli-panda-api branch `feat/item-placement`).
// Single source of the shapes the FE expects — adjust here when the API settles.

export const CONTAINER_KIND = {
    STOCK: 'STOCK',
    TRASH: 'TRASH',
} as const

export type ContainerKind = (typeof CONTAINER_KIND)[keyof typeof CONTAINER_KIND]

export interface SystemRef {
    uid: string
    name: string
}

export interface ContainerSystemRef extends SystemRef {
    systemCode: string | null
}

/** GET /facility/default-systems */
export interface DefaultSystems {
    stock: ContainerSystemRef | null
    trash: ContainerSystemRef | null
}

/** PUT /facility/default-systems (admin): absent key = unchanged, null = clear */
export interface DefaultSystemsUpdate {
    stock?: { uid: string } | null
    trash?: { uid: string } | null
}

export interface CodebookRef {
    uid: string
    name: string
    code?: string | null
}

export interface PhysicalItemHolder {
    uid: string
    name: string
    systemCode: string | null
    parentPath: SystemRef[]
}

/** One row of GET /physical-items */
export interface PhysicalItemRow {
    uid: string
    name?: string | null
    eun: string | null
    serialNumber: string | null
    catalogueItem: { uid: string; name: string; catalogueNumber: string | null } | null
    itemUsage: CodebookRef | null
    conditionStatus: CodebookRef | null
    isDelivered: boolean
    holder: PhysicalItemHolder | null
    /** set when the holder's parent is a configured container */
    inContainer: ContainerKind | null
}

export interface PhysicalItemsPage {
    data: PhysicalItemRow[]
    totalCount: number
}

export interface PhysicalItemsQuery {
    search?: string
    spareFor?: string
    container?: ContainerKind
    includeUndelivered?: boolean
    page: number
    pageSize: number
}

export type SourceAfterMove = 'KEEP' | 'DELETE'
export type DisplacedTarget = 'SWAP' | 'STOCK' | 'TRASH' | 'SYSTEM'

export interface PlacementItemFields {
    itemUsage?: { uid: string } | null
    conditionStatus?: { uid: string } | null
}

// lastUpdateTime: absent = no check, null = "never written"
export interface PlacementSource {
    systemUid: string
    lastUpdateTime?: string | null
    afterMove?: SourceAfterMove
}

export type PlacementDestination =
    | { systemUid: string; lastUpdateTime?: string | null }
    | {
          newSystem: {
              parentUid: string
              /** defaults: catalogue name / first allowed level / parent's location */
              name?: string
              systemLevel?: string
              location?: { uid: string } | null
          }
      }
    | { container: ContainerKind }

export interface PlacementDisplaced {
    expectedItemUid: string
    to: DisplacedTarget
    /** systemUid / lastUpdateTime only with to: 'SYSTEM' */
    systemUid?: string
    lastUpdateTime?: string | null
    item?: PlacementItemFields
}

/** POST /physical-item/{itemUid}/placement[?dryRun=true] body (unknown keys → 400) */
export interface PlacementRequest {
    /** null only when the item has no holder */
    source: PlacementSource | null
    destination: PlacementDestination
    item?: PlacementItemFields
    displaced?: PlacementDisplaced
}

export interface PlacementItemRef {
    uid: string
    eun: string | null
    catalogueName: string | null
    /** item's own name / serial — labels items without EUN or catalogue item */
    name?: string | null
    serialNumber?: string | null
}

/** uid is null for a system the dryRun would create */
export interface PlacementSystemRef {
    uid: string | null
    name: string
    systemCode: string | null
    container: ContainerKind | null
    isNew: boolean
}

export interface PlacementMove {
    item: PlacementItemRef
    from: PlacementSystemRef | null
    to: PlacementSystemRef
    operation: 'MOVE' | 'DISPLACED'
}

export interface PlacementCreatedSystem {
    system: PlacementSystemRef
    parent: PlacementSystemRef
    systemLevel: string | null
    responsible: CodebookRef | null
    location: CodebookRef | null
    zone: CodebookRef | null
    forItemUid: string
}

export interface PlacementDeletedSystem {
    system: PlacementSystemRef
    reason: 'AFTER_MOVE' | 'CONTAINER_EMPTIED'
}

export interface PlacementReleasedSpareLink {
    spareSystem: PlacementSystemRef
    coveredSystem: PlacementSystemRef
}

/** audit ChangeEntry (itemUsage / conditionStatus) */
export interface PlacementChangeEntry {
    field: string
    type: string
    oldValue: CodebookRef | null
    newValue: CodebookRef | null
}

export interface PlacementItemChanges {
    item: PlacementItemRef
    changes: PlacementChangeEntry[]
}

export interface PlacementTouchedSystem extends PlacementSystemRef {
    outsideResponsibility: boolean
}

/** POST /physical-item/{itemUid}/placement response (same for dryRun and the real write) */
export interface PlacementPlan {
    dryRun: boolean
    operationId: string | null
    moves: PlacementMove[]
    createdSystems: PlacementCreatedSystem[]
    deletedSystems: PlacementDeletedSystem[]
    releasedSpareLinks: PlacementReleasedSpareLink[]
    itemChanges: PlacementItemChanges[]
    touchedSystems: PlacementTouchedSystem[]
    outsideResponsibility: PlacementSystemRef[]
}

export const PLACEMENT_CONFLICT_CODE = {
    STALE: 'STALE',
    ITEM_MOVED: 'ITEM_MOVED',
    DESTINATION_OCCUPIED: 'DESTINATION_OCCUPIED',
    HAS_CHILDREN: 'HAS_CHILDREN',
    CONTAINER: 'CONTAINER',
} as const

/** 422 code: the facility has no Stock/Trash container configured */
export const CONTAINER_NOT_CONFIGURED_CODE = 'CONTAINER_NOT_CONFIGURED'

export type PlacementConflictCode =
    (typeof PLACEMENT_CONFLICT_CODE)[keyof typeof PLACEMENT_CONFLICT_CODE]

// History: placement rows are `historyType: 'GENERAL'` with changes
// { field: 'physicalItem', type: 'physicalItem', oldValue: V|null (OUT), newValue: V|null (IN) },
// V = PlacementItemSnapshot & { direction, operation, counterpart } — parsed by
// system-detail/history/placementHistory.ts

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

/** PUT /facility/default-systems (admin) */
export interface DefaultSystemsUpdate {
    stock: { uid: string } | null
    trash: { uid: string } | null
}

export interface CodebookRef {
    uid: string
    name: string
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
    eun: string | null
    serialNumber: string | null
    catalogueItem: { uid: string; name: string; catalogueNumber: string | null } | null
    itemUsage: CodebookRef | null
    conditionStatus: CodebookRef | null
    isDelivered: boolean
    holder: PhysicalItemHolder | null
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
    itemUsage?: { uid: string }
    conditionStatus?: { uid: string }
}

export interface PlacementSource {
    systemUid: string
    lastUpdateTime: string | null
    afterMove: SourceAfterMove
}

export type PlacementDestination =
    | { systemUid: string; lastUpdateTime: string | null }
    | {
          newSystem: {
              parentUid: string
              name: string
              systemLevel: string
              location?: { uid: string }
          }
      }
    | { container: ContainerKind }

export interface PlacementDisplaced {
    expectedItemUid: string
    to: DisplacedTarget
    systemUid?: string
    lastUpdateTime?: string | null
    item?: PlacementItemFields
}

/** POST /physical-item/{itemUid}/placement[?dryRun=true] body */
export interface PlacementRequest {
    source: PlacementSource
    destination: PlacementDestination
    item?: PlacementItemFields
    displaced?: PlacementDisplaced
}

export interface PlacementMove {
    itemUid: string
    eun: string | null
    from: SystemRef | null
    to: SystemRef
}

export interface PlacementCreatedSystem {
    uid?: string | null
    name: string
    parent?: SystemRef | null
}

export interface PlacementReleasedSpareLink {
    spareSystem: SystemRef
    forSystem: SystemRef
}

export interface PlacementFieldChange {
    itemUid: string
    eun: string | null
    field: 'itemUsage' | 'conditionStatus' | string
    oldValue: CodebookRef | null
    newValue: CodebookRef | null
}

/** POST /physical-item/{itemUid}/placement response (same for dryRun and the real write) */
export interface PlacementPlan {
    dryRun: boolean
    moves: PlacementMove[]
    createdSystems: PlacementCreatedSystem[]
    deletedSystems: SystemRef[]
    releasedSpareLinks: PlacementReleasedSpareLink[]
    fieldChanges: PlacementFieldChange[]
    outsideResponsibility: SystemRef[]
    affectedSystemUids: string[]
}

export const PLACEMENT_CONFLICT_CODE = {
    STALE: 'STALE',
    ITEM_MOVED: 'ITEM_MOVED',
    DESTINATION_OCCUPIED: 'DESTINATION_OCCUPIED',
    HAS_CHILDREN: 'HAS_CHILDREN',
    CONTAINER: 'CONTAINER',
} as const

export type PlacementConflictCode =
    (typeof PLACEMENT_CONFLICT_CODE)[keyof typeof PLACEMENT_CONFLICT_CODE]

/** History ChangeEntry for a placement (`field: 'physicalItem'`) on the audited system. */
export interface PlacementItemSnapshot {
    uid: string
    eun: string | null
    catalogueName: string | null
}

export interface PlacementCounterpart {
    uid: string
    name: string
    systemCode: string | null
}

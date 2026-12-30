import type { SystemLevel } from '@/types/constants/systemLevel'

import type {
    CodebookRef,
    ContainerKind,
    DisplacedTarget,
    PhysicalItemRow,
    SourceAfterMove,
    SystemRef,
} from './api/placement.types'

export type PlacementMode = 'move' | 'replace' | 'add'

export type DestinationKind = 'EXISTING' | 'NEW' | ContainerKind

/** A system chosen in SystemTargetPicker. */
export interface PickedSystem {
    uid: string
    name: string
    systemCode: string | null
    systemLevel: SystemLevel | null
    parentPath: SystemRef[]
    location?: CodebookRef | null
    /** item currently held by the system (occupied target) */
    item: {
        uid: string
        eun: string | null
        itemUsage?: CodebookRef | null
        conditionStatus?: CodebookRef | null
    } | null
}

export interface ItemFieldValues {
    itemUsage: CodebookRef | null
    conditionStatus: CodebookRef | null
}

export interface NewSystemValues {
    parent: PickedSystem | null
    name: string
    systemLevel: SystemLevel | null
    /** undefined = inherit the parent's (not sent), null = cleared by the user */
    location: CodebookRef | null | undefined
}

export interface PlacementFormValues {
    mode: PlacementMode
    // Move: where the current item goes
    destinationKind: DestinationKind | null
    destinationSystem: PickedSystem | null
    newSystem: NewSystemValues
    // Replace / Add: the item that comes into this system
    incomingItem: PhysicalItemRow | null
    // fields of the item being placed (current item for Move, incoming for Replace/Add)
    item: ItemFieldValues
    // the item pushed out of the destination (Move into occupied / Replace)
    displacedTo: DisplacedTarget | null
    displacedSystem: PickedSystem | null
    displacedItem: ItemFieldValues
    // the system the placed item leaves
    sourceAfter: SourceAfterMove
}

/** Minimal view of the system the dialog was opened on. */
export interface PlacementContextSystem {
    uid: string
    name: string
    systemCode: string | null
    parentPath: SystemRef[]
    childrenCount: number
    lastUpdateTime: string | null
    item: {
        uid: string
        eun: string | null
        catalogueName: string | null
        itemUsage: CodebookRef | null
        conditionStatus: CodebookRef | null
    } | null
}

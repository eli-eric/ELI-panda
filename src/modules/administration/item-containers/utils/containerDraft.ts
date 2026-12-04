import type {
    ContainerKind,
    ContainerSystemRef,
    DefaultSystems,
    DefaultSystemsUpdate,
    PickedSystem,
} from '@/modules/shared/system/item-placement'
import { getAllowedChildSystemLevels } from '@/modules/shared/system/system-create/utils/systemLevelRules'
import { SystemLevel } from '@/types/constants/systemLevel'

// Per-item subsystems are SUBSYSTEMS_AND_PARTS under Stock and TRASH under Trash; the
// container's level must allow that child level (the API answers 400 otherwise).
const CONTAINER_CHILD_LEVEL: Record<ContainerKind, SystemLevel> = {
    STOCK: SystemLevel.SubsystemsAndParts,
    TRASH: SystemLevel.Trash,
}

export const canHoldContainerSubsystems = (
    kind: ContainerKind,
    level: SystemLevel | null | undefined,
): boolean => !!level && getAllowedChildSystemLevels(level).includes(CONTAINER_CHILD_LEVEL[kind])

export const EMPTY_CONTAINERS: DefaultSystems = { stock: null, trash: null }

export const CONTAINER_KEYS: Record<ContainerKind, keyof DefaultSystems> = {
    STOCK: 'stock',
    TRASH: 'trash',
}

export const toContainerRef = (system: PickedSystem): ContainerSystemRef => ({
    uid: system.uid,
    name: system.name,
    systemCode: system.systemCode,
})

/** PUT body: only uids, null = not configured. */
export const toDefaultSystemsUpdate = (draft: DefaultSystems): DefaultSystemsUpdate => ({
    stock: draft.stock ? { uid: draft.stock.uid } : null,
    trash: draft.trash ? { uid: draft.trash.uid } : null,
})

export const isContainersDraftChanged = (
    saved: DefaultSystems | null | undefined,
    draft: DefaultSystems,
): boolean =>
    (saved?.stock?.uid ?? null) !== (draft.stock?.uid ?? null) ||
    (saved?.trash?.uid ?? null) !== (draft.trash?.uid ?? null)

/** The same system can't be both Stock and Trash. */
export const isSameSystemForBoth = (draft: DefaultSystems): boolean =>
    !!draft.stock && draft.stock.uid === draft.trash?.uid

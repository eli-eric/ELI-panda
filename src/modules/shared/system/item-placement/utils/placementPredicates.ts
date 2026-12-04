import type { ContainerKind, DefaultSystems, SystemRef } from '../api/placement.types'
import { CONTAINER_KIND } from '../api/placement.types'

interface TargetCandidate {
    uid: string
    parentPath: ReadonlyArray<Pick<SystemRef, 'uid'>> | null | undefined
    item: { uid: string } | null | undefined
}

export interface TargetRules {
    /** the system the dialog acts on: never a target, nor its descendants */
    selfUid?: string | null
    /** configured Stock/Trash containers: never hold an item directly */
    containerUids?: ReadonlyArray<string>
    excludeUids?: ReadonlyArray<string>
    /** occupied systems are selectable (Move destination) — otherwise only empty ones */
    allowOccupied?: boolean
}

export const isOccupied = (system: Pick<TargetCandidate, 'item'>): boolean => !!system.item?.uid

export const isSelfOrDescendant = (
    system: Pick<TargetCandidate, 'uid' | 'parentPath'>,
    selfUid: string,
): boolean =>
    system.uid === selfUid || !!system.parentPath?.some(ancestor => ancestor.uid === selfUid)

export const getContainerUids = (defaults: DefaultSystems | null | undefined): string[] =>
    [defaults?.stock?.uid, defaults?.trash?.uid].filter((uid): uid is string => !!uid)

export const isContainerConfigured = (
    defaults: DefaultSystems | null | undefined,
    kind: ContainerKind,
): boolean => !!(kind === CONTAINER_KIND.STOCK ? defaults?.stock : defaults?.trash)

export const getContainerKindOf = (
    uid: string,
    defaults: DefaultSystems | null | undefined,
): ContainerKind | null => {
    if (defaults?.stock?.uid === uid) return CONTAINER_KIND.STOCK
    if (defaults?.trash?.uid === uid) return CONTAINER_KIND.TRASH
    return null
}

/** Stock/Trash when one of the ancestors is a configured container (item sits in its subsystem). */
export const getEnclosingContainer = (
    parentPath: ReadonlyArray<Pick<SystemRef, 'uid'>> | null | undefined,
    defaults: DefaultSystems | null | undefined,
): ContainerKind | null => {
    for (const ancestor of parentPath ?? []) {
        const kind = getContainerKindOf(ancestor.uid, defaults)
        if (kind) return kind
    }
    return null
}

const isExcluded = (uid: string, rules: TargetRules) =>
    !!rules.excludeUids?.includes(uid) || !!rules.containerUids?.includes(uid)

// per-item Stock/Trash subsystems are reached through the Stock/Trash options only
const isInsideContainer = (candidate: TargetCandidate, rules: TargetRules) =>
    !!candidate.parentPath?.some(ancestor => rules.containerUids?.includes(ancestor.uid))

/**
 * Selectable in SystemTargetPicker: not self/descendant, not a container nor inside one,
 * empty unless allowed.
 */
export const isValidTarget = (candidate: TargetCandidate, rules: TargetRules): boolean => {
    if (rules.selfUid && isSelfOrDescendant(candidate, rules.selfUid)) return false
    if (isExcluded(candidate.uid, rules) || isInsideContainer(candidate, rules)) return false
    return rules.allowOccupied || !isOccupied(candidate)
}

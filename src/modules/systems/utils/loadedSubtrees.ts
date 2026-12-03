import type { SystemDetail } from '@/types/responses/systems'

import { addSubsystems } from './index'

export interface LoadedSubtree {
    uid: string
    subsystems: SystemDetail[]
}

const hasLoadedChildren = (system: SystemDetail): boolean => Boolean(system.subSystems?.length)

/**
 * Uids of systems whose children were lazily loaded into the overview cache
 * (i.e. rows the user expanded), parents before children.
 */
export const collectLoadedSubtreeUids = (data: SystemDetail[] | undefined): string[] =>
    (data ?? [])
        .filter(hasLoadedChildren)
        .flatMap(system => [system.uid, ...collectLoadedSubtreeUids(system.subSystems)])

const findSystem = (data: SystemDetail[] | undefined, uid: string): SystemDetail | undefined => {
    for (const system of data ?? []) {
        if (system.uid === uid) return system
        const nested = findSystem(system.subSystems, uid)
        if (nested) return nested
    }
    return undefined
}

/**
 * Subtrees to re-attach after a refresh: fresh ones where available, otherwise the
 * children currently in the cache (refetch failed, or the row was expanded meanwhile).
 * Parents first.
 */
export const resolveSubtrees = (
    current: SystemDetail[] | undefined,
    refetchedUids: string[],
    fresh: LoadedSubtree[],
): LoadedSubtree[] => {
    const freshByUid = new Map(fresh.map(subtree => [subtree.uid, subtree.subsystems]))
    const uids = [...new Set([...refetchedUids, ...collectLoadedSubtreeUids(current)])]
    return uids.flatMap(uid => {
        const subsystems = freshByUid.get(uid) ?? findSystem(current, uid)?.subSystems
        return subsystems?.length ? [{ uid, subsystems }] : []
    })
}

/** Re-attaches subtrees to a freshly fetched list; order must be parents first. */
export const mergeLoadedSubtrees = (
    data: SystemDetail[],
    subtrees: LoadedSubtree[],
): SystemDetail[] =>
    subtrees.reduce((acc, { uid, subsystems }) => addSubsystems(acc, subsystems, uid), data)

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

/** Re-attaches subtrees to a freshly fetched list; order must be parents first. */
export const mergeLoadedSubtrees = (
    data: SystemDetail[],
    subtrees: LoadedSubtree[],
): SystemDetail[] =>
    subtrees.reduce((acc, { uid, subsystems }) => addSubsystems(acc, subsystems, uid), data)

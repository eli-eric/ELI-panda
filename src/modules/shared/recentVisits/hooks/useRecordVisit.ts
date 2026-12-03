import { useEffect } from 'react'

import { useRecentVisitsStore } from '../store/useRecentVisitsStore'
import type { RecentVisitEntity, RecentVisitType } from '../types'
import { useRecentVisitsUserKey } from './useRecentVisitsUserKey'

/**
 * Records a visit of an entity detail for the dashboard "Recently visited" list.
 * Pass `null` until the detail has loaded — the visit is recorded once the name is known,
 * and again only when the uid / name / code change.
 */
export const useRecordVisit = (
    type: RecentVisitType,
    entity: RecentVisitEntity | null | undefined,
): void => {
    const userKey = useRecentVisitsUserKey()
    const uid = entity?.uid
    const name = entity?.name
    const code = entity?.code ?? undefined

    useEffect(() => {
        if (!userKey || !uid || !name) return
        useRecentVisitsStore.getState().recordVisit(userKey, type, { uid, name, code })
    }, [userKey, type, uid, name, code])
}

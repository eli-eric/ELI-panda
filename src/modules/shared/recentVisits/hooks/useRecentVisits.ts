import { useCallback, useEffect } from 'react'

import { useRecentVisitsStore } from '../store/useRecentVisitsStore'
import type { RecentVisits } from '../types'
import { createEmptyRecentVisits } from '../utils/recentVisits'
import { useRecentVisitsUserKey } from './useRecentVisitsUserKey'

const NO_VISITS: RecentVisits = createEmptyRecentVisits()

/** The signed-in user's recent visits (loaded from localStorage on mount) + a clear action. */
export const useRecentVisits = () => {
    const userKey = useRecentVisitsUserKey()
    const visits = useRecentVisitsStore(state =>
        userKey ? state.getVisits(userKey) : NO_VISITS,
    )

    useEffect(() => {
        if (userKey) useRecentVisitsStore.getState().load(userKey)
    }, [userKey])

    const clear = useCallback(() => {
        if (userKey) useRecentVisitsStore.getState().clear(userKey)
    }, [userKey])

    return { visits, clear }
}

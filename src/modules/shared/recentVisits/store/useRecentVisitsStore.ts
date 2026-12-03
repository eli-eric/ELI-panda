import { create } from 'zustand'

import type { RecentVisitEntity, RecentVisits, RecentVisitType } from '../types'
import {
    addRecentVisit,
    createEmptyRecentVisits,
    readStoredRecentVisits,
    removeStoredRecentVisits,
    writeStoredRecentVisits,
} from '../utils/recentVisits'

const EMPTY_VISITS: RecentVisits = createEmptyRecentVisits()

interface RecentVisitsStore {
    // in-memory mirror of localStorage, keyed by user (uid / email)
    visitsByUser: Record<string, RecentVisits>
    getVisits: (userKey: string) => RecentVisits
    load: (userKey: string) => void
    recordVisit: (
        userKey: string,
        type: RecentVisitType,
        entity: RecentVisitEntity,
        visitedAt?: number,
    ) => void
    clear: (userKey: string) => void
}

/**
 * Recently opened systems / orders / catalogue items, per user, browser-only.
 * Not using zustand `persist` because the storage key depends on the signed-in user.
 */
export const useRecentVisitsStore = create<RecentVisitsStore>()((set, get) => ({
    visitsByUser: {},
    getVisits: userKey => get().visitsByUser[userKey] ?? EMPTY_VISITS,
    load: userKey =>
        set(state => ({
            visitsByUser: {
                ...state.visitsByUser,
                [userKey]: readStoredRecentVisits(userKey) ?? get().getVisits(userKey),
            },
        })),
    recordVisit: (userKey, type, entity, visitedAt = Date.now()) => {
        // re-read storage so visits recorded in another tab are not overwritten;
        // fall back to memory when storage is unavailable
        const current = readStoredRecentVisits(userKey) ?? get().getVisits(userKey)
        const next = { ...current, [type]: addRecentVisit(current[type], entity, visitedAt) }
        writeStoredRecentVisits(userKey, next)
        set(state => ({ visitsByUser: { ...state.visitsByUser, [userKey]: next } }))
    },
    clear: userKey => {
        removeStoredRecentVisits(userKey)
        set(state => ({
            visitsByUser: { ...state.visitsByUser, [userKey]: createEmptyRecentVisits() },
        }))
    },
}))

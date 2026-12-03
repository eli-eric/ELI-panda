import type { RecentVisit, RecentVisitEntity, RecentVisits, RecentVisitType } from '../types'
import { RECENT_VISIT_TYPES, RECENT_VISITS_CAP } from '../types'

const STORAGE_KEY_PREFIX = 'panda-recent-visits'

export const getRecentVisitsStorageKey = (userKey: string): string =>
    `${STORAGE_KEY_PREFIX}:${userKey}`

export const createEmptyRecentVisits = (): RecentVisits => ({
    [RECENT_VISIT_TYPES.SYSTEM]: [],
    [RECENT_VISIT_TYPES.ORDER]: [],
    [RECENT_VISIT_TYPES.CATALOGUE_ITEM]: [],
})

const VISIT_TYPES = Object.values(RECENT_VISIT_TYPES)

/** Newest first, deduped by uid, capped. */
export const addRecentVisit = (
    list: RecentVisit[],
    entity: RecentVisitEntity,
    visitedAt: number,
): RecentVisit[] => {
    const entry: RecentVisit = {
        uid: entity.uid,
        name: entity.name,
        ...(entity.code ? { code: entity.code } : {}),
        visitedAt,
    }
    return [entry, ...list.filter(visit => visit.uid !== entity.uid)].slice(0, RECENT_VISITS_CAP)
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value)

const isRecentVisit = (value: unknown): value is RecentVisit =>
    isRecord(value) &&
    typeof value.uid === 'string' &&
    typeof value.name === 'string' &&
    typeof value.visitedAt === 'number' &&
    (value.code === undefined || typeof value.code === 'string')

const parseVisitList = (value: unknown): RecentVisit[] =>
    Array.isArray(value) ? value.filter(isRecentVisit).slice(0, RECENT_VISITS_CAP) : []

/** Validates whatever came out of storage; anything malformed is dropped. */
export const parseRecentVisits = (raw: unknown): RecentVisits => {
    if (!isRecord(raw)) return createEmptyRecentVisits()
    return VISIT_TYPES.reduce((acc, type: RecentVisitType) => {
        acc[type] = parseVisitList(raw[type])
        return acc
    }, createEmptyRecentVisits())
}

const readRawStorage = (userKey: string): string | null | undefined => {
    try {
        return localStorage.getItem(getRecentVisitsStorageKey(userKey))
    } catch {
        return undefined
    }
}

const parseJson = (raw: string): unknown => {
    try {
        return JSON.parse(raw)
    } catch {
        return null
    }
}

/** `null` when storage itself is unavailable (blocked / private mode). */
export const readStoredRecentVisits = (userKey: string): RecentVisits | null => {
    const raw = readRawStorage(userKey)
    if (raw === undefined) return null
    return raw ? parseRecentVisits(parseJson(raw)) : createEmptyRecentVisits()
}

export const writeStoredRecentVisits = (userKey: string, visits: RecentVisits): void => {
    try {
        localStorage.setItem(getRecentVisitsStorageKey(userKey), JSON.stringify(visits))
    } catch {
        // storage full or blocked — the in-memory list still works for this session
    }
}

export const removeStoredRecentVisits = (userKey: string): void => {
    try {
        localStorage.removeItem(getRecentVisitsStorageKey(userKey))
    } catch {
        // blocked storage — nothing to remove
    }
}

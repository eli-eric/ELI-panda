import { getErrorMessageText, getErrorStatus } from '@/types/http'

import type { PlacementConflictCode } from '../api/placement.types'
import { CONTAINER_NOT_CONFIGURED_CODE, PLACEMENT_CONFLICT_CODE } from '../api/placement.types'

const HTTP_CONFLICT = 409
const HTTP_UNPROCESSABLE = 422

const CONFLICT_CODES: ReadonlySet<string> = new Set(Object.values(PLACEMENT_CONFLICT_CODE))

// queryMutate (toAxiosError) puts the body's `code` on the error and on response.data
const readErrorCode = (error: unknown): string | undefined =>
    (error as { code?: string })?.code ??
    (error as { response?: { data?: { code?: string } } })?.response?.data?.code

const readBodyMessage = (error: unknown): string =>
    (error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? ''

export const getPlacementConflictCode = (error: unknown): PlacementConflictCode | null => {
    if (getErrorStatus(error) !== HTTP_CONFLICT) return null
    const code = readErrorCode(error)
    return code && CONFLICT_CODES.has(code) ? (code as PlacementConflictCode) : null
}

/** 409: the plan is out of date — refresh and stay on Review. */
export const isPlacementConflict = (error: unknown): boolean =>
    getErrorStatus(error) === HTTP_CONFLICT

/** 422: Stock/Trash container is not configured for the facility. */
export const isContainerNotConfigured = (error: unknown): boolean =>
    getErrorStatus(error) === HTTP_UNPROCESSABLE ||
    readErrorCode(error) === CONTAINER_NOT_CONFIGURED_CODE

/** The backend's own message (shown as-is), or '' when there is none worth showing. */
export const getPlacementErrorMessage = (error: unknown): string =>
    readBodyMessage(error).trim() || getErrorMessageText(error)

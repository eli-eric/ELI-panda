import { toAxiosError } from '@/types/http'

import {
    getPlacementConflictCode,
    getPlacementErrorMessage,
    isContainerNotConfigured,
    isPlacementConflict,
} from '../placementErrors'

// the shape queryMutate rejects with (fetchClient error → toAxiosError)
const httpError = (status: number, body: Record<string, unknown>) =>
    toAxiosError(
        Object.assign(new Error(String(body.message ?? `HTTP ${status}`)), {
            status,
            ...body,
            details: body,
        }),
    )

describe('placementErrors', () => {
    it('reads the 409 conflict code', () => {
        const error = httpError(409, { code: 'ITEM_MOVED', message: 'Item was moved meanwhile' })
        expect(isPlacementConflict(error)).toBe(true)
        expect(getPlacementConflictCode(error)).toBe('ITEM_MOVED')
        expect(getPlacementErrorMessage(error)).toBe('Item was moved meanwhile')
    })

    it('ignores unknown codes and other statuses', () => {
        expect(getPlacementConflictCode(httpError(409, { code: 'NOPE' }))).toBeNull()
        expect(getPlacementConflictCode(httpError(400, { code: 'STALE' }))).toBeNull()
        expect(isPlacementConflict(httpError(400, {}))).toBe(false)
    })

    it('422 means the container is not configured', () => {
        expect(isContainerNotConfigured(httpError(422, { message: 'Stock not set' }))).toBe(true)
    })

    it('drops synthetic messages', () => {
        expect(getPlacementErrorMessage(httpError(500, {}))).toBe('')
    })
})

import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useRef, useState } from 'react'
import { useIntl } from 'react-intl'
import { toast } from 'sonner'

import { message } from '@/i18n/src/messages'

import type { PlacementPlan, PlacementRequest, SystemRef } from '../api/placement.types'
import { postPlacement } from '../api/placementApi'
import type { PlacementContextSystem, PlacementFormValues, PlacementMode } from '../types'
import { buildPlacementRequest, getTokenSystemUids } from '../utils/buildPlacementRequest'
import { confirmPlacement } from '../utils/placementConfirm'
import {
    getPlacementErrorMessage,
    isContainerNotConfigured,
    isPlacementConflict,
} from '../utils/placementErrors'
import { invalidateAfterPlacement, invalidateStaleSystems } from '../utils/placementInvalidation'
import { loadSystemTokens } from '../utils/systemTokens'

const labels = message.itemPlacement

interface PreparedPlacement {
    values: PlacementFormValues
    itemUid: string
    request: PlacementRequest
    plan: PlacementPlan
    tokenUids: string[]
}

interface UsePlacementSubmitOptions {
    mode: PlacementMode
    system: PlacementContextSystem
    onSuccess?: (plan: PlacementPlan) => void
}

/** The source system the user explicitly chose to delete (container subsystems go silently). */
const getExplicitlyDeleted = ({ plan }: PreparedPlacement): SystemRef[] =>
    plan.deletedSystems
        .filter(deleted => deleted.reason === 'AFTER_MOVE')
        .map(deleted => ({ uid: deleted.system.uid ?? '', name: deleted.system.name }))

/**
 * Options → dryRun preview → Confirm. Tokens come from the system-detail cache; a 409 shows
 * the server's message, refreshes the tokens and the plan, and keeps the user on Review.
 */
export const usePlacementSubmit = ({ mode, system, onSuccess }: UsePlacementSubmitOptions) => {
    const { formatMessage: fm } = useIntl()
    const queryClient = useQueryClient()
    const [prepared, setPrepared] = useState<PreparedPlacement | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const submittingRef = useRef(false)

    const describeError = useCallback(
        (error: unknown, fallbackId: string) => {
            if (isContainerNotConfigured(error)) {
                return (
                    getPlacementErrorMessage(error) ||
                    fm({ id: labels.errors.containerNotConfigured })
                )
            }
            return getPlacementErrorMessage(error) || fm({ id: fallbackId })
        },
        [fm],
    )

    const prepareOnce = useCallback(
        async (values: PlacementFormValues): Promise<PreparedPlacement> => {
            const tokenUids = getTokenSystemUids(values, system)
            const tokens = await loadSystemTokens(queryClient, tokenUids)
            const { itemUid, request } = buildPlacementRequest(values, system, tokens)
            const plan = await postPlacement(itemUid, request, true)
            const next = { values, itemUid, request, plan, tokenUids }
            setPrepared(next)
            return next
        },
        [queryClient, system],
    )

    /** dryRun; a 409 (something changed meanwhile) refreshes and retries once. */
    const prepare = useCallback(
        async (values: PlacementFormValues): Promise<PreparedPlacement> => {
            try {
                return await prepareOnce(values)
            } catch (error) {
                if (!isPlacementConflict(error)) throw error
                await invalidateStaleSystems(queryClient, getTokenSystemUids(values, system))
                return prepareOnce(values)
            }
        },
        [prepareOnce, queryClient, system],
    )

    /** onStepComplete of Options: a thrown Error keeps the wizard on Options with its message. */
    const preview = useCallback(
        async (values: PlacementFormValues) => {
            setPrepared(null)
            try {
                await prepare(values)
            } catch (error) {
                throw new Error(describeError(error, labels.errors.preview))
            }
        },
        [prepare, describeError],
    )

    const refreshAfterConflict = useCallback(
        async (current: PreparedPlacement) => {
            await invalidateStaleSystems(queryClient, current.tokenUids)
            try {
                await prepare(current.values)
            } catch (error) {
                setPrepared(null)
                toast.error(describeError(error, labels.errors.preview))
            }
        },
        [queryClient, prepare, describeError],
    )

    const confirm = useCallback(async () => {
        const current = prepared
        if (!current || submittingRef.current) return
        const proceed = await confirmPlacement(current.plan, getExplicitlyDeleted(current), fm)
        if (!proceed) return

        submittingRef.current = true
        setIsSubmitting(true)
        const promise = postPlacement(current.itemUid, current.request, false)
        toast.promise(promise, {
            loading: fm({ id: labels.toast.loading[mode] }),
            success: fm({ id: labels.toast.success[mode] }),
            error: (error: unknown) =>
                isPlacementConflict(error)
                    ? `${describeError(error, labels.toast.error)} — ${fm({ id: labels.toast.conflict })}`
                    : describeError(error, labels.toast.error),
        })
        try {
            const result = await promise
            await invalidateAfterPlacement(queryClient, result, [...current.tokenUids, system.uid])
            onSuccess?.(result)
        } catch (error) {
            if (isPlacementConflict(error)) await refreshAfterConflict(current)
        } finally {
            submittingRef.current = false
            setIsSubmitting(false)
        }
    }, [
        prepared,
        fm,
        mode,
        describeError,
        queryClient,
        system.uid,
        onSuccess,
        refreshAfterConflict,
    ])

    return { preview, confirm, plan: prepared?.plan ?? null, isSubmitting }
}

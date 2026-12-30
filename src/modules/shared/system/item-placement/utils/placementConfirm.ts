import type { IntlShape } from 'react-intl'

import { isFeatureEnabled } from '@/config/featureFlags'
import { message } from '@/i18n/src/messages'
import {
    markSystemEditConfirmed,
    useSystemEditConfirmationStore,
} from '@/modules/shared/system/edit-permission'
import { confirmWithWarningModal } from '@/store/useWarningModalStore'

import type { PlacementPlan, SystemRef } from '../api/placement.types'

type FormatMessage = IntlShape['formatMessage']

const messages = message.itemPlacement.confirm

/** Touched systems outside the user's responsibility not yet confirmed in this session. */
export const getUnconfirmedOutsideSystems = (plan: PlacementPlan): SystemRef[] => {
    if (!isFeatureEnabled('enableTeamResponsibility')) return []
    const { isConfirmed } = useSystemEditConfirmationStore.getState()
    // new systems (uid null in a dryRun) inherit from their parent and need no confirm
    return plan.outsideResponsibility
        .filter((system): system is typeof system & { uid: string } => !!system.uid)
        .filter(system => !isConfirmed(system.uid))
        .map(({ uid, name }) => ({ uid, name }))
}

const joinNames = (systems: ReadonlyArray<SystemRef>) => systems.map(s => s.name).join(', ')

export const buildPlacementConfirmMessage = (
    outside: ReadonlyArray<SystemRef>,
    deleted: ReadonlyArray<SystemRef>,
    fm: FormatMessage,
): string | null => {
    const parts = [
        outside.length ? fm({ id: messages.outside }, { names: joinNames(outside) }) : null,
        deleted.length ? fm({ id: messages.deleted }, { names: joinNames(deleted) }) : null,
    ].filter(Boolean)
    if (!parts.length) return null
    return [...parts, fm({ id: messages.question })].join(' ')
}

/**
 * ONE confirm before the write: every touched system outside the user's responsibility
 * (soft lock) plus a source system that will be deleted. Resolves true to proceed.
 */
export const confirmPlacement = async (
    plan: PlacementPlan,
    explicitlyDeleted: ReadonlyArray<SystemRef>,
    fm: FormatMessage,
): Promise<boolean> => {
    const outside = getUnconfirmedOutsideSystems(plan)
    const text = buildPlacementConfirmMessage(outside, explicitlyDeleted, fm)
    if (!text) return true
    const confirmed = await confirmWithWarningModal(text)
    if (confirmed) outside.forEach(system => markSystemEditConfirmed(system.uid))
    return confirmed
}

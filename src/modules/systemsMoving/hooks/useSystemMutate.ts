import { useCallback } from 'react'
import { useIntl } from 'react-intl'
import { toast } from 'sonner'

import { useGraphQLMutation } from '@/hooks/fetch/useGraphQL'
import { message } from '@/i18n/src/messages'
import { gql } from '@/types/gql'
import type {
    MoveSystemMutationMutationVariables,
    SystemUpdateInput,
    UpdateSystemMovingMutationMutationVariables,
} from '@/types/gql/graphql'
import type { SystemDetail } from '@/types/responses/systems'
import { whereC, whereN } from '@/utils/graphql/mutations'

import type { SystemMovingFormType } from '../SystemsMoving.cont'

const UPDATE_SYSTEM = gql(`
  mutation UpdateSystemMovingMutation(
    $where: SystemWhere
    $update: SystemUpdateInput!
  ) {
    updateSystems(where: $where, update: $update) {
      systems {
        ...SystemDetail
      }
    }
  }
`)

const MOVE_SYSTEM = gql(`
  mutation MoveSystemMutation(
    $systemUid: ID!
    $newParentUid: ID!
    $oldParentUid: ID
  ) {
    moveSystem(
      systemUid: $systemUid
      newParentUid: $newParentUid
      oldParentUid: $oldParentUid
    )
  }
`)

const messages = message.common.systemsMoving.toast

type FieldsUpdate = UpdateSystemMovingMutationMutationVariables & { update: SystemUpdateInput }

/** GraphQL update for the fields editable in the Moving dialog (incl. description). */
export const buildSystemFieldsUpdate = (
    system: SystemDetail,
    data: SystemMovingFormType,
): FieldsUpdate => ({
    where: { uid: system.uid },
    update: {
        name: data.name,
        description: data.description,
        location: {
            connect: data.location?.uid ? whereC(data.location.uid) : undefined,
            disconnect: system.location?.uid ? whereC(system.location.uid) : undefined,
        },
        responsible: {
            connect: data.responsible?.uid ? whereN(data.responsible.uid) : undefined,
            disconnect: system.responsible?.uid ? whereN(system.responsible.uid) : undefined,
        },
        zone: {
            connect: data.zone?.uid ? whereN(data.zone.uid) : undefined,
            disconnect: system.zone?.uid ? whereN(system.zone.uid) : undefined,
        },
    },
})

type MoveStep = 'move' | 'fields'

interface GraphQLClientErrorLike {
    response?: { errors?: { message?: string }[] }
}

/** graphql-request errors embed the whole request in `message`; prefer the GraphQL error. */
const getErrorReason = (error: unknown): string => {
    const graphQLMessage = (error as GraphQLClientErrorLike)?.response?.errors?.[0]?.message
    if (graphQLMessage) return graphQLMessage
    return error instanceof Error ? error.message : String(error)
}

class MoveStepError extends Error {
    constructor(
        readonly step: MoveStep,
        cause: unknown,
    ) {
        super(getErrorReason(cause))
    }
}

const isMoveStepError = (error: unknown): error is MoveStepError => error instanceof MoveStepError

const isMovedDespiteError = (error: unknown): boolean =>
    isMoveStepError(error) && error.step === 'fields'

export interface MoveAndSaveInput {
    systemName: string
    targetName: string
    move: MoveSystemMutationMutationVariables
    update: FieldsUpdate
}

export interface MoveAndSaveResult {
    moved: boolean
    fieldsSaved: boolean
}

/**
 * Moving dialog save. Two non-atomic GraphQL calls, ordered so a failure never
 * leaves edited fields on an unmoved system: move first, then the field update.
 * If the move fails nothing is changed; if the field update fails the system
 * stays moved and the toast says the field changes were not saved.
 */
export const useSystemMutation = () => {
    const { formatMessage: fm } = useIntl()
    const { mutateAsync: updateAsync, isPending: updatePending } = useGraphQLMutation(UPDATE_SYSTEM)
    const { mutateAsync: moveAsync, isPending: movePending } = useGraphQLMutation(MOVE_SYSTEM)

    const runStep = useCallback(async (step: MoveStep, run: () => Promise<unknown>) => {
        try {
            await run()
        } catch (error) {
            throw new MoveStepError(step, error)
        }
    }, [])

    const moveAndSave = useCallback(
        async ({ systemName, targetName, move, update }: MoveAndSaveInput) => {
            const names = { name: systemName, target: targetName }
            const promise = (async () => {
                await runStep('move', () => moveAsync(move))
                await runStep('fields', () => updateAsync(update))
            })()

            toast.promise(promise, {
                loading: fm({ id: messages.moving }, names),
                success: fm({ id: messages.moved }, names),
                error: (error: unknown) => {
                    const id = isMovedDespiteError(error)
                        ? messages.movedButFieldsFailed
                        : messages.moveFailed
                    const reason = error instanceof Error ? error.message : String(error)
                    return fm({ id }, { ...names, error: reason })
                },
            })

            return promise.then(
                (): MoveAndSaveResult => ({ moved: true, fieldsSaved: true }),
                (error): MoveAndSaveResult => ({
                    moved: isMovedDespiteError(error),
                    fieldsSaved: false,
                }),
            )
        },
        [fm, moveAsync, updateAsync, runStep],
    )

    return {
        moveAndSave,
        loading: updatePending || movePending,
    }
}

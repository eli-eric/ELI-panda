import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useIntl } from 'react-intl'

import { Form } from '@/components/form/Form'
import { SheetFormButtons } from '@/components/sheet-form-buttons'
import { message } from '@/i18n/src/messages'
import { useSystems } from '@/modules/systems/hooks/useSystems'
import {
    addSubsystem,
    filterSubsystem,
    filterSubsystemFromSubsystems,
} from '@/modules/systems/utils'
import { useDynamicModalStore } from '@/store/useDynamicModalStore'
import { ROLE } from '@/types/constants/roles'
import type { SystemDetail } from '@/types/responses/systems'

import { buildSystemFieldsUpdate, useSystemMutation } from '../hooks/useSystemMutate'
import { useSystemMovingStore } from '../store/useSystemMovingStore'
import type { SystemMovingFormType } from '../SystemsMoving.cont'
import { SystemMovingForm } from './SystemMoving.form'

interface SystemsMovingType extends SystemDetail {
    tableId: string
}

interface SystemMovingEditFormProps {
    childSystem: SystemsMovingType
    parentSystem: SystemsMovingType
    onClose?: () => void
}

export const SystemMovingEditForm = ({
    childSystem,
    parentSystem,
    onClose,
}: SystemMovingEditFormProps) => {
    const { formatMessage: fm } = useIntl()
    const formMethods = useForm<SystemMovingFormType>()
    const { setValue, reset, formState } = formMethods

    const { tableIdLeft, tableIdRight, clear } = useSystemMovingStore()

    const systemsLeft = useSystems(tableIdLeft)
    const systemsRight = useSystems(tableIdRight)

    const queryClient = useQueryClient()
    const { closeModal } = useDynamicModalStore()

    const childParentUid =
        childSystem?.parentPath && childSystem?.parentPath[childSystem?.parentPath?.length - 1].uid

    const { moveAndSave, loading } = useSystemMutation()

    const mutateSubsystem = useCallback(
        (system, method, formData) => {
            if (!childSystem?.uid) return
            if (!system.query.search) {
                system.mutate(prev => prev && method(childSystem?.uid, prev), {
                    revalidate: false,
                })
            }
            const newParentPath = [{ uid: parentSystem?.uid, name: parentSystem?.name }]
            if (!parentSystem) return
            system.mutate(
                prev =>
                    prev &&
                    parentSystem.subSystems &&
                    addSubsystem(
                        parentSystem.uid,
                        { ...childSystem, ...formData, parentPath: newParentPath },
                        prev,
                    ),
                {
                    revalidate: false,
                },
            )
        },
        [childSystem, parentSystem],
    )

    const onSuccess = useCallback(
        // formData is undefined when only the move succeeded (fields not saved)
        (formData?: SystemMovingFormType) => {
            const systemActions = {
                [tableIdLeft]: {
                    systems: systemsLeft,
                    oppositeSystems: systemsRight,
                },
                [tableIdRight]: {
                    systems: systemsRight,
                    oppositeSystems: systemsLeft,
                },
            }
            const currentAction = systemActions[parentSystem?.tableId as keyof typeof systemActions]

            if (!currentAction || !childSystem) {
                return
            }

            queryClient.setQueryData<SystemDetail[]>(
                ['subsystems', { uid: parentSystem?.uid }],
                prev => {
                    if (prev) {
                        const newSubsystems = [...prev]
                        newSubsystems.push({ ...childSystem, ...formData })
                        return newSubsystems
                    }
                    return prev
                },
            )

            queryClient.setQueryData<SystemDetail[]>(
                ['subsystems', { uid: childParentUid }],
                prev => {
                    if (prev) {
                        return filterSubsystemFromSubsystems(childSystem.uid, prev)
                    }
                    return prev
                },
            )

            mutateSubsystem(currentAction.oppositeSystems, filterSubsystem, formData)

            mutateSubsystem(currentAction.systems, filterSubsystem, formData)

            clear()
            closeModal('system-moving-dialog')
        },
        [
            childSystem,
            parentSystem,
            systemsLeft,
            systemsRight,
            tableIdLeft,
            tableIdRight,
            childParentUid,
            queryClient,
            mutateSubsystem,
            clear,
            closeModal,
        ],
    )

    useEffect(() => {
        reset()
        setValue('name', childSystem?.name || '')
        setValue('description', childSystem?.description)
        setValue('responsible', childSystem?.responsible)
        setValue('zone', childSystem?.zone)
        setValue('location', childSystem?.location)
        setValue('systemType', childSystem?.systemType)
        setValue('systemCode', childSystem?.systemCode)
    }, [childSystem, setValue, reset])

    const updateSystem = useCallback(
        async (data: SystemMovingFormType) => {
            if (!childSystem?.uid || !parentSystem?.uid) return
            const { moved, fieldsSaved } = await moveAndSave({
                systemName: childSystem.name,
                targetName: parentSystem.name,
                move: {
                    systemUid: childSystem.uid,
                    newParentUid: parentSystem.uid,
                    oldParentUid: childParentUid,
                },
                update: buildSystemFieldsUpdate(childSystem, data),
            })
            // move failed → nothing changed; keep the dialog open (toast explains)
            if (!moved) return
            onSuccess(fieldsSaved ? data : undefined)
        },
        [childSystem, childParentUid, parentSystem, moveAndSave, onSuccess],
    )

    const handleExit = useCallback(() => {
        reset()
        onClose?.()
    }, [reset, onClose])

    return (
        <div className="space-y-4">
            <Form formMethods={formMethods} onSubmit={updateSystem} enableLeaveWarning={false}>
                <SheetFormButtons
                    onSubmit={formMethods.handleSubmit(updateSystem)}
                    onExit={handleExit}
                    editRole={ROLE.SYSTEM_EDIT}
                    loading={loading}
                    isFormDirty={formState.isDirty}
                    saveLabel={fm({ id: message.common.buttons.save })}
                    exitLabel={fm({ id: message.common.buttons.exit })}
                />
                <SystemMovingForm
                    parentPath={[
                        ...(parentSystem?.parentPath || []),
                        { name: parentSystem?.name || '', uid: parentSystem?.uid || '' },
                    ]}
                />
            </Form>
        </div>
    )
}

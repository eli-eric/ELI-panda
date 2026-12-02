'use client'

import type { FC } from 'react'
import { useMemo } from 'react'
import { useIntl } from 'react-intl'

import {
    InlineFieldCombobox,
    InlineFieldInput,
    InlineFieldModalSelect,
    InlineFieldSelect,
    InlineFieldTextArea,
} from '@/components/ui/inline-field'
import { message } from '@/i18n/src/messages'
import { useLocationSelectionModal } from '@/modules/shared/form/location/hooks/useLocationSelectionModal'
import { useSystemTypeSelectionModal } from '@/modules/shared/form/systemType/hooks/useSystemTypeSelectionModal'
import { getAllowedEditLevels } from '@/modules/shared/system/system-create/utils/systemLevelRules'
import { CODEBOOK } from '@/types/constants/codebook'
import { isSystemLevel, SystemLevel } from '@/types/constants/systemLevel'

import { toNullableText, toUidRef, useSystemFieldSave } from '../hooks/useSystemFieldSave'
import type { SystemDetail } from '../types'
import { SystemCodeActions } from './SystemCodeActions.cont'

interface SystemFieldProps {
    system: SystemDetail
    className?: string
}

const fields = message.systemHierarchy.fields

const rejectEmptyName = () => Promise.reject(new Error('System name cannot be empty'))

// parentPath ends with the direct parent; its level drives the allowed levels
const getParentLevel = (system: SystemDetail): SystemLevel | null => {
    const parent = system.parentPath.at(-1)
    return parent && parent.uid === system.parentUid ? (parent.systemLevel ?? null) : null
}

export const SystemNameField: FC<SystemFieldProps> = ({ system, className }) => {
    const { formatMessage: fm } = useIntl()
    const { saveSystem, readOnly, isPending } = useSystemFieldSave(system.uid)

    return (
        <InlineFieldInput
            label={fm({ id: fields.name })}
            value={system.name}
            onSave={value => {
                const name = value.trim()
                return name ? saveSystem({ name }) : rejectEmptyName()
            }}
            isPending={isPending}
            disabled={readOnly}
            className={className}
        />
    )
}

export const SystemDescriptionField: FC<SystemFieldProps> = ({ system, className }) => {
    const { formatMessage: fm } = useIntl()
    const { saveSystem, readOnly, isPending } = useSystemFieldSave(system.uid)

    return (
        <InlineFieldTextArea
            label={fm({ id: fields.description })}
            value={system.description}
            onSave={value => saveSystem({ description: toNullableText(value) })}
            isPending={isPending}
            disabled={readOnly}
            className={className}
        />
    )
}

/** System code (with generate / release), level, type, location, zone. */
export const SystemClassificationFields: FC<SystemFieldProps> = ({ system }) => {
    const { formatMessage: fm } = useIntl()
    const { saveSystem, readOnly, isPending } = useSystemFieldSave(system.uid)
    const { openLocationModal } = useLocationSelectionModal()
    const { openSystemTypeModal } = useSystemTypeSelectionModal()

    const parentLevel = getParentLevel(system)
    const levelOptions = useMemo(
        () =>
            getAllowedEditLevels(parentLevel, system.systemLevel).map(level => ({
                value: level,
                label: fm({ id: message.systemHierarchy.systemLevels[level] }),
            })),
        [fm, parentLevel, system.systemLevel],
    )

    return (
        <>
            <InlineFieldInput
                label={fm({ id: fields.systemCode })}
                value={system.systemCode}
                onSave={value => saveSystem({ systemCode: toNullableText(value) })}
                isPending={isPending}
                disabled={readOnly}
                rightAction={<SystemCodeActions system={system} disabled={readOnly || isPending} />}
            />
            <InlineFieldSelect
                label={fm({ id: fields.systemLevel })}
                value={system.systemLevel}
                options={levelOptions}
                onSave={value => saveSystem({ systemLevel: isSystemLevel(value) ? value : null })}
                isPending={isPending}
                disabled={readOnly}
            />
            <InlineFieldModalSelect
                label={fm({ id: fields.systemType })}
                value={system.systemType?.uid ?? null}
                displayValue={system.systemType?.name ?? null}
                onOpenModal={onSelect => openSystemTypeModal(onSelect)}
                onSave={uid => saveSystem({ systemType: toUidRef(uid) })}
                isPending={isPending}
                disabled={readOnly}
            />
            <InlineFieldModalSelect
                label={fm({ id: fields.location })}
                value={system.location?.uid ?? null}
                displayValue={system.location?.name ?? null}
                onOpenModal={onSelect => openLocationModal(onSelect)}
                onSave={uid => saveSystem({ location: toUidRef(uid) })}
                isPending={isPending}
                disabled={readOnly}
            />
            <InlineFieldCombobox
                label={fm({ id: fields.zone })}
                value={system.zone?.uid ?? null}
                displayValue={system.zone?.name ?? null}
                codebook={CODEBOOK.ZONE}
                onSave={uid => saveSystem({ zone: toUidRef(uid) })}
                isPending={isPending}
                disabled={readOnly}
            />
            {/* attribute only classifies key systems (as in the pre-REST sheet) */}
            {system.systemLevel === SystemLevel.KeySystems && (
                <InlineFieldCombobox
                    label={fm({ id: fields.attribute })}
                    value={system.attribute?.uid ?? null}
                    displayValue={system.attribute?.name ?? null}
                    codebook={CODEBOOK.SYSTEM_ATTRIBUTE}
                    onSave={uid => saveSystem({ attribute: toUidRef(uid) })}
                    isPending={isPending}
                    disabled={readOnly}
                />
            )}
        </>
    )
}

import type { FC } from 'react'
import { useCallback, useMemo } from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import { useIntl } from 'react-intl'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { message } from '@/i18n/src/messages'
import { SelectLocationCombo } from '@/modules/shared/form/location/SelectLocation.combo'
import {
    canCreateUnder,
    getAllowedChildSystemLevels,
} from '@/modules/shared/system/system-create/utils/systemLevelRules'
import { CODEBOOK } from '@/types/constants/codebook'

import type { DefaultSystems } from '../../api/placement.types'
import type { usePlacementFormActions } from '../../hooks/usePlacementFormActions'
import type {
    DestinationKind,
    PickedSystem,
    PlacementContextSystem,
    PlacementFormValues,
} from '../../types'
import { getDestinationOptions } from '../../utils/placementOptions'
import { getContainerUids, getEnclosingContainer } from '../../utils/placementPredicates'
import { OptionRadioGroup } from '../OptionRadioGroup.comp'
import { SystemTargetPicker } from '../SystemTargetPicker.cont'

const labels = message.itemPlacement.destination

type Actions = ReturnType<typeof usePlacementFormActions>

interface MoveDestinationSectionProps {
    system: PlacementContextSystem
    defaults: DefaultSystems | null
    actions: Actions
}

const isValidParent = (system: PickedSystem) =>
    !!system.systemLevel && canCreateUnder(system.systemLevel)

const NewSystemFields: FC<{ actions: Actions; containerUids: string[] }> = ({
    actions,
    containerUids,
}) => {
    const { formatMessage: fm } = useIntl()
    const { watch, register, control } = useFormContext<PlacementFormValues>()
    const parent = watch('newSystem.parent')
    const location = watch('newSystem.location')
    const levels = useMemo(
        () => (parent?.systemLevel ? getAllowedChildSystemLevels(parent.systemLevel) : []),
        [parent?.systemLevel],
    )
    const parentRules = useMemo(() => ({ containerUids, allowOccupied: true }), [containerUids])

    return (
        <div className="space-y-3 rounded-md border p-3" data-testid="placement-new-system">
            <SystemTargetPicker
                label={fm({ id: labels.newParent })}
                value={parent}
                onChange={actions.changeNewSystemParent}
                rules={parentRules}
                isSelectable={isValidParent}
                testId="placement-new-parent-picker"
            />
            <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                    <Label htmlFor="placement-new-name">{fm({ id: labels.newName })}</Label>
                    <Input id="placement-new-name" {...register('newSystem.name')} />
                </div>
                <div className="space-y-1">
                    <Label>{fm({ id: labels.newLevel })}</Label>
                    <Controller
                        control={control}
                        name="newSystem.systemLevel"
                        render={({ field }) => (
                            <Select
                                value={field.value ?? ''}
                                onValueChange={field.onChange}
                                disabled={levels.length === 0}
                            >
                                <SelectTrigger className="w-full" data-testid="placement-new-level">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {levels.map(level => (
                                        <SelectItem key={level} value={level}>
                                            {fm({
                                                id: message.systemHierarchy.systemLevels[level],
                                            })}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                    />
                </div>
            </div>
            <SelectLocationCombo
                locationField={{
                    name: 'newSystem.location',
                    label: fm({ id: labels.newLocation }),
                    placeholder: fm({
                        id: location === null ? labels.locationNone : labels.locationInherit,
                    }),
                    codebook: CODEBOOK.LOCATION,
                    rounded: 'rounded-md',
                }}
            />
        </div>
    )
}

/** Move: where the current item goes (existing / new system / Stock / Trash). */
export const MoveDestinationSection: FC<MoveDestinationSectionProps> = ({
    system,
    defaults,
    actions,
}) => {
    const { formatMessage: fm } = useIntl()
    const { watch } = useFormContext<PlacementFormValues>()
    const destinationKind = watch('destinationKind')
    const destinationSystem = watch('destinationSystem')

    const containerUids = useMemo(() => getContainerUids(defaults), [defaults])
    const options = useMemo(
        () =>
            getDestinationOptions({
                defaults,
                currentContainer: getEnclosingContainer(system.parentPath, defaults),
            }),
        [defaults, system.parentPath],
    )
    const destinationRules = useMemo(
        () => ({ selfUid: system.uid, containerUids, allowOccupied: true }),
        [system.uid, containerUids],
    )
    const getOptionLabel = useCallback((kind: DestinationKind) => fm({ id: labels[kind] }), [fm])

    return (
        <div className="space-y-3">
            <OptionRadioGroup
                name="destination"
                label={fm({ id: labels.label })}
                options={options}
                value={destinationKind}
                onChange={actions.changeDestinationKind}
                getOptionLabel={getOptionLabel}
            />
            {destinationKind === 'EXISTING' && (
                <SystemTargetPicker
                    label={fm({ id: labels.pickSystem })}
                    value={destinationSystem}
                    onChange={actions.changeDestinationSystem}
                    rules={destinationRules}
                    testId="placement-destination-picker"
                />
            )}
            {destinationKind === 'NEW' && (
                <NewSystemFields actions={actions} containerUids={containerUids} />
            )}
        </div>
    )
}

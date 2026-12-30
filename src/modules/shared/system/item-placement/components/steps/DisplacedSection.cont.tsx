import type { FC } from 'react'
import { useCallback, useMemo } from 'react'
import { useFormContext } from 'react-hook-form'
import { useIntl } from 'react-intl'

import { message } from '@/i18n/src/messages'

import type { DefaultSystems, DisplacedTarget } from '../../api/placement.types'
import type { usePlacementFormActions } from '../../hooks/usePlacementFormActions'
import type { PlacementContextSystem, PlacementFormValues } from '../../types'
import { getSourceSystemUid } from '../../utils/buildPlacementRequest'
import { getDisplacedOptions } from '../../utils/placementOptions'
import { getContainerUids } from '../../utils/placementPredicates'
import { OptionRadioGroup } from '../OptionRadioGroup.comp'
import { SystemTargetPicker } from '../SystemTargetPicker.cont'
import { ItemFieldsSection } from './ItemFieldsSection.comp'

const labels = message.itemPlacement.displaced

interface DisplacedSectionProps {
    system: PlacementContextSystem
    defaults: DefaultSystems | null
    actions: ReturnType<typeof usePlacementFormActions>
}

/** "Item currently in X goes to": Swap / Stock / Trash / Other system, plus its fields. */
export const DisplacedSection: FC<DisplacedSectionProps> = ({ system, defaults, actions }) => {
    const { formatMessage: fm } = useIntl()
    const { watch } = useFormContext<PlacementFormValues>()
    const values = watch()
    const { mode, displacedTo, displacedSystem, incomingItem, destinationSystem } = values

    const options = useMemo(
        () => getDisplacedOptions({ mode, defaults, incoming: incomingItem }),
        [mode, defaults, incomingItem],
    )
    const sourceUid = getSourceSystemUid(values, system)
    const destinationUid = mode === 'move' ? destinationSystem?.uid : system.uid
    const rules = useMemo(
        () => ({
            containerUids: getContainerUids(defaults),
            excludeUids: [system.uid, sourceUid, destinationUid].filter(
                (uid): uid is string => !!uid,
            ),
            allowOccupied: false,
        }),
        [defaults, system.uid, sourceUid, destinationUid],
    )
    const getOptionLabel = useCallback(
        (target: DisplacedTarget) =>
            fm({ id: target === 'SWAP' && mode !== 'move' ? labels.SWAP_REPLACE : labels[target] }),
        [fm, mode],
    )
    const holderName = mode === 'move' ? (destinationSystem?.name ?? '') : system.name

    return (
        <div
            className="space-y-3 rounded-md border border-dashed p-3"
            data-testid="placement-displaced"
        >
            <OptionRadioGroup
                name="displaced"
                label={
                    mode === 'move'
                        ? fm({ id: labels.label }, { system: holderName })
                        : fm({ id: labels.labelReplace })
                }
                options={options}
                value={displacedTo}
                onChange={actions.changeDisplacedTo}
                getOptionLabel={getOptionLabel}
            />
            {displacedTo === 'SYSTEM' && (
                <SystemTargetPicker
                    label={fm({ id: labels.pickSystem })}
                    value={displacedSystem}
                    onChange={target => actions.setDisplacedSystem(target)}
                    rules={rules}
                    testId="placement-displaced-picker"
                />
            )}
            <ItemFieldsSection name="displacedItem" title={fm({ id: labels.fields })} />
        </div>
    )
}

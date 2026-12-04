import type { FC } from 'react'
import { useFormContext } from 'react-hook-form'
import { useIntl } from 'react-intl'

import { message } from '@/i18n/src/messages'

import type { PlacementActionsContext } from '../../hooks/usePlacementFormActions'
import { usePlacementFormActions } from '../../hooks/usePlacementFormActions'
import type { PlacementFormValues } from '../../types'
import { needsDisplaced } from '../../utils/placementOptions'
import { ItemPicker } from '../ItemPicker.cont'
import { DisplacedSection } from './DisplacedSection.cont'
import { ItemFieldsSection } from './ItemFieldsSection.comp'
import { MoveDestinationSection } from './MoveDestinationSection.cont'
import { SourceAfterSection } from './SourceAfterSection.cont'

const labels = message.itemPlacement

/** Step 1 — every choice of the placement on one screen (per 02-ux-flow.md). */
export const OptionsStep: FC<PlacementActionsContext> = context => {
    const { formatMessage: fm } = useIntl()
    const { watch } = useFormContext<PlacementFormValues>()
    const actions = usePlacementFormActions(context)
    const values = watch()
    const { system, defaults } = context
    const isMove = values.mode === 'move'
    const hasPlacedItem = isMove || !!values.incomingItem

    return (
        <div className="space-y-5" data-testid="placement-options-step">
            {isMove ? (
                <MoveDestinationSection system={system} defaults={defaults} actions={actions} />
            ) : (
                <ItemPicker
                    label={fm({ id: labels.item.incoming })}
                    systemUid={system.uid}
                    value={values.incomingItem}
                    onChange={actions.changeIncomingItem}
                />
            )}
            {needsDisplaced(values) && hasPlacedItem && (
                <DisplacedSection system={system} defaults={defaults} actions={actions} />
            )}
            {hasPlacedItem && (
                <ItemFieldsSection name="item" title={fm({ id: labels.item.fields })} />
            )}
            <SourceAfterSection system={system} defaults={defaults} actions={actions} />
        </div>
    )
}

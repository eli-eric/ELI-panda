import type { FC } from 'react'
import { useCallback, useMemo } from 'react'
import { useFormContext } from 'react-hook-form'
import { useIntl } from 'react-intl'

import { message } from '@/i18n/src/messages'
import { useSystemDetail } from '@/modules/shared/system/system-detail/hooks/queries/useSystemDetail'

import type { DefaultSystems, SourceAfterMove } from '../../api/placement.types'
import type { usePlacementFormActions } from '../../hooks/usePlacementFormActions'
import type { PlacementContextSystem, PlacementFormValues } from '../../types'
import { getSourceAfterOptions, needsDisplaced } from '../../utils/placementOptions'
import { getEnclosingContainer } from '../../utils/placementPredicates'
import { OptionRadioGroup } from '../OptionRadioGroup.comp'

const labels = message.itemPlacement.sourceAfter

interface SourceAfterSectionProps {
    system: PlacementContextSystem
    defaults: DefaultSystems | null
    actions: ReturnType<typeof usePlacementFormActions>
}

/** "This system afterwards" (Move) / "The item's previous system afterwards" (Replace / Add). */
export const SourceAfterSection: FC<SourceAfterSectionProps> = ({ system, defaults, actions }) => {
    const { formatMessage: fm } = useIntl()
    const { watch } = useFormContext<PlacementFormValues>()
    const values = watch()
    const isMove = values.mode === 'move'
    const holderUid = isMove ? null : (values.incomingItem?.holder?.uid ?? null)
    // also primes the source's concurrency token for the request
    const { system: holder } = useSystemDetail(holderUid)

    const childrenCount = isMove
        ? system.childrenCount
        : (holder?.statistics.directSubsystemsCount ?? null)
    const inContainer = isMove
        ? getEnclosingContainer(system.parentPath, defaults)
        : (values.incomingItem?.inContainer ?? null)
    const displacedTo = needsDisplaced(values) ? values.displacedTo : null

    const options = useMemo(
        () => getSourceAfterOptions({ childrenCount, inContainer, displacedTo }),
        [childrenCount, inContainer, displacedTo],
    )
    const getOptionLabel = useCallback((after: SourceAfterMove) => fm({ id: labels[after] }), [fm])

    if (!isMove && !values.incomingItem) return null

    if (inContainer && !isMove) {
        return (
            <p
                className="text-xs text-muted-foreground"
                data-testid="placement-source-auto-removed"
            >
                {fm({ id: labels.autoRemoved })}
            </p>
        )
    }

    return (
        <OptionRadioGroup
            name="source-after"
            label={fm({ id: isMove ? labels.labelMove : labels.labelOther })}
            options={options}
            value={values.sourceAfter}
            onChange={actions.setSourceAfter}
            getOptionLabel={getOptionLabel}
        />
    )
}

import { Loader2 } from 'lucide-react'
import type { FC } from 'react'
import { useMemo, useState } from 'react'
import { useIntl } from 'react-intl'

import { useCodebook } from '@/hooks/fetch/useCodebook'
import { message } from '@/i18n/src/messages'
import { FormWizard, WizardStep } from '@/modules/shared/form/wizardV3'
import { useSystemDetail } from '@/modules/shared/system/system-detail/hooks/queries/useSystemDetail'
import type { SystemDetail } from '@/modules/shared/system/system-detail/types'
import { CODEBOOK } from '@/types/constants/codebook'

import type {
    CodebookRef,
    DefaultSystems,
    PhysicalItemRow,
    PlacementPlan,
} from '../api/placement.types'
import { useDefaultSystems } from '../hooks/useDefaultSystems'
import { usePlacementSubmit } from '../hooks/usePlacementSubmit'
import type { PlacementFormValues, PlacementMode } from '../types'
import { resolvePlacementMode, toPlacementContextSystem } from '../utils/contextSystem'
import { buildInitialValues } from '../utils/initialValues'
import { isOptionsStepValid } from '../utils/placementOptions'
import { findDamagedCondition } from '../utils/placementPresets'
import { OptionsStep } from './steps/OptionsStep.cont'
import { ReviewStep } from './steps/ReviewStep.comp'

const labels = message.itemPlacement

export interface PlacementDialogProps {
    mode: PlacementMode
    systemUid: string
    /** Replace from the Spare Parts tab: the spare's item, pre-selected */
    preselectedItem?: PhysicalItemRow | null
    onSuccess?: (plan: PlacementPlan) => void
    onClose?: () => void
}

interface PlacementWizardProps extends Omit<PlacementDialogProps, 'systemUid' | 'onClose'> {
    detail: SystemDetail
    defaults: DefaultSystems | null
    damagedCondition: CodebookRef | null
}

const noopSubmit = () => undefined

const PlacementWizard: FC<PlacementWizardProps> = ({
    mode,
    detail,
    defaults,
    damagedCondition,
    preselectedItem,
    onSuccess,
}) => {
    const { formatMessage: fm } = useIntl()
    const system = useMemo(() => toPlacementContextSystem(detail), [detail])
    // the form starts from the state at opening; later detail refetches don't reset it
    const [initialValues] = useState(() =>
        buildInitialValues({ mode, system, defaults, damagedCondition, preselectedItem }),
    )
    const { preview, confirm, plan, isSubmitting } = usePlacementSubmit({ mode, system, onSuccess })

    return (
        <FormWizard<PlacementFormValues> onSubmit={noopSubmit} initialValues={initialValues}>
            <WizardStep<PlacementFormValues>
                id="options"
                title={fm({ id: labels.steps.options })}
                validate={isOptionsStepValid}
                onStepComplete={preview}
            >
                <OptionsStep
                    system={system}
                    defaults={defaults}
                    damagedCondition={damagedCondition}
                />
            </WizardStep>
            <WizardStep<PlacementFormValues>
                id="review"
                title={fm({ id: labels.steps.review })}
                hideDefaultNavigation
            >
                {({ handleBack }) => (
                    <ReviewStep
                        mode={mode}
                        plan={plan}
                        isSubmitting={isSubmitting}
                        onBack={handleBack}
                        onConfirm={confirm}
                    />
                )}
            </WizardStep>
        </FormWizard>
    )
}

/**
 * PlacementDialog — Move / Replace / Add an item (Form Wizard V3: Options → Review).
 * Waits for the system detail and the facility's Stock/Trash containers.
 */
export const PlacementDialogContainer: FC<PlacementDialogProps> = ({
    mode,
    systemUid,
    preselectedItem,
    onSuccess,
}) => {
    const { formatMessage: fm } = useIntl()
    const { system: detail } = useSystemDetail(systemUid)
    const defaultsQuery = useDefaultSystems()
    const { data: conditions } = useCodebook(CODEBOOK.ITEM_CONDITION_STATUS)
    const damagedCondition = useMemo(() => findDamagedCondition(conditions?.data), [conditions])

    if (!detail || defaultsQuery.isLoading) {
        return (
            <div
                className="flex items-center gap-2 p-4 text-sm text-muted-foreground"
                role="status"
            >
                <Loader2 className="size-4 animate-spin" />
                {fm({ id: labels.loading })}
            </div>
        )
    }

    return (
        <PlacementWizard
            mode={resolvePlacementMode(mode, !!detail.physicalItem)}
            detail={detail}
            // unavailable containers only disable the Stock/Trash options
            defaults={defaultsQuery.data ?? null}
            damagedCondition={damagedCondition}
            preselectedItem={preselectedItem}
            onSuccess={onSuccess}
        />
    )
}

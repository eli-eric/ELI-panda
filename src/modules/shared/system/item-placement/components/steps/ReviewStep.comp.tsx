import { AlertTriangle, Loader2 } from 'lucide-react'
import type { FC, ReactNode } from 'react'
import { useIntl } from 'react-intl'

import { Button } from '@/components/ui/button'
import { isFeatureEnabled } from '@/config/featureFlags'
import { message } from '@/i18n/src/messages'

import type { CodebookRef, PlacementPlan } from '../../api/placement.types'
import type { PlacementMode } from '../../types'

const labels = message.itemPlacement.review
const bold = { b: (chunks: ReactNode) => <strong key="b">{chunks}</strong> }

interface ReviewSectionProps {
    title: string
    testId: string
    children: ReactNode
}

const ReviewSection: FC<ReviewSectionProps> = ({ title, testId, children }) => (
    <section className="space-y-1" data-testid={testId}>
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {title}
        </h4>
        <ul className="space-y-0.5 text-sm">{children}</ul>
    </section>
)

const FIELD_LABELS: Record<string, string> = {
    itemUsage: message.itemPlacement.item.itemUsage,
    conditionStatus: message.itemPlacement.item.conditionStatus,
}

interface ReviewStepProps {
    mode: PlacementMode
    plan: PlacementPlan | null
    isSubmitting: boolean
    onBack: () => void
    onConfirm: () => void
}

const flattenItemChanges = (plan: PlacementPlan) =>
    plan.itemChanges.flatMap(({ item, changes }) => changes.map(change => ({ item, change })))

const hasAnyChange = (plan: PlacementPlan) =>
    plan.moves.length + plan.createdSystems.length + plan.deletedSystems.length > 0

/** Step 2 — the server's dryRun plan: exactly what Confirm will do. */
export const ReviewStep: FC<ReviewStepProps> = ({
    mode,
    plan,
    isSubmitting,
    onBack,
    onConfirm,
}) => {
    const { formatMessage: fm } = useIntl()
    const empty = fm({ id: labels.empty })
    const valueName = (value: CodebookRef | null) => value?.name ?? empty
    const fieldChanges = plan ? flattenItemChanges(plan) : []
    // same gate as the confirm (placementConfirm): no soft lock → no warning
    const showOutsideWarning = isFeatureEnabled('enableTeamResponsibility')

    return (
        <div className="space-y-4" data-testid="placement-review-step">
            {plan && (
                <div className="space-y-4 rounded-md border bg-muted/20 p-3">
                    {!hasAnyChange(plan) && <p className="text-sm">{fm({ id: labels.nothing })}</p>}
                    {plan.moves.length > 0 && (
                        <ReviewSection title={fm({ id: labels.moves })} testId="review-moves">
                            {plan.moves.map(move => (
                                <li key={`${move.item.uid}-${move.operation}`}>
                                    {fm(
                                        { id: labels.move },
                                        {
                                            ...bold,
                                            eun: move.item.eun ?? move.item.uid,
                                            from: move.from?.name ?? empty,
                                            to: move.to.name,
                                        },
                                    )}
                                </li>
                            ))}
                        </ReviewSection>
                    )}
                    {plan.createdSystems.length > 0 && (
                        <ReviewSection
                            title={fm({ id: labels.createdSystems })}
                            testId="review-created"
                        >
                            {plan.createdSystems.map(created => (
                                <li key={created.forItemUid}>
                                    {fm(
                                        { id: labels.createdUnder },
                                        {
                                            name: created.system.name,
                                            parent: created.parent.name,
                                        },
                                    )}
                                </li>
                            ))}
                        </ReviewSection>
                    )}
                    {plan.deletedSystems.length > 0 && (
                        <ReviewSection
                            title={fm({ id: labels.deletedSystems })}
                            testId="review-deleted"
                        >
                            {plan.deletedSystems.map(deleted => (
                                <li key={deleted.system.uid ?? deleted.system.name}>
                                    {deleted.reason === 'CONTAINER_EMPTIED'
                                        ? fm(
                                              { id: labels.deletedAutomatically },
                                              { name: deleted.system.name },
                                          )
                                        : deleted.system.name}
                                </li>
                            ))}
                        </ReviewSection>
                    )}
                    {plan.releasedSpareLinks.length > 0 && (
                        <ReviewSection
                            title={fm({ id: labels.releasedSpareLinks })}
                            testId="review-released"
                        >
                            {plan.releasedSpareLinks.map(link => (
                                <li key={`${link.spareSystem.uid}-${link.coveredSystem.uid}`}>
                                    {fm(
                                        { id: labels.releasedLink },
                                        {
                                            spare: link.spareSystem.name,
                                            system: link.coveredSystem.name,
                                        },
                                    )}
                                </li>
                            ))}
                        </ReviewSection>
                    )}
                    {fieldChanges.length > 0 && (
                        <ReviewSection
                            title={fm({ id: labels.fieldChanges })}
                            testId="review-fields"
                        >
                            {fieldChanges.map(({ item, change }) => (
                                <li key={`${item.uid}-${change.field}`}>
                                    {fm(
                                        { id: labels.fieldChange },
                                        {
                                            ...bold,
                                            eun: item.eun ?? item.uid,
                                            field: FIELD_LABELS[change.field]
                                                ? fm({ id: FIELD_LABELS[change.field] })
                                                : change.field,
                                            from: valueName(change.oldValue),
                                            to: valueName(change.newValue),
                                        },
                                    )}
                                </li>
                            ))}
                        </ReviewSection>
                    )}
                    {showOutsideWarning && plan.outsideResponsibility.length > 0 && (
                        <div
                            className="flex gap-2 rounded-md border border-amber-300 bg-amber-500/10 p-2 text-sm text-amber-800 dark:border-amber-800 dark:text-amber-300"
                            data-testid="review-outside"
                        >
                            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                            <div>
                                <p className="font-medium">
                                    {fm({ id: labels.outside })}:{' '}
                                    {plan.outsideResponsibility.map(s => s.name).join(', ')}
                                </p>
                                <p className="text-xs">{fm({ id: labels.outsideNote })}</p>
                            </div>
                        </div>
                    )}
                </div>
            )}
            <div className="flex justify-between">
                <Button type="button" variant="outline" onClick={onBack} disabled={isSubmitting}>
                    {fm({ id: labels.back })}
                </Button>
                <Button
                    type="button"
                    onClick={onConfirm}
                    disabled={!plan || isSubmitting}
                    data-testid="placement-confirm"
                >
                    {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                    {fm({ id: labels.confirm[mode] })}
                </Button>
            </div>
        </div>
    )
}

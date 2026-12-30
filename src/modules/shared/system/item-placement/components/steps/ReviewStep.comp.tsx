import { AlertTriangle, Loader2 } from 'lucide-react'
import type { FC, ReactNode } from 'react'
import { useIntl } from 'react-intl'

import { Button } from '@/components/ui/button'
import { isFeatureEnabled } from '@/config/featureFlags'
import { message } from '@/i18n/src/messages'

import type {
    CodebookRef,
    PlacementChangeEntry,
    PlacementItemRef,
    PlacementMove,
    PlacementPlan,
} from '../../api/placement.types'
import type { PlacementMode } from '../../types'
import { systemLabel } from '../../utils/placementLabels'

const labels = message.itemPlacement.review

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

interface ItemReviewGroup {
    item: PlacementItemRef
    moves: PlacementMove[]
    changes: PlacementChangeEntry[]
}

/** One entry per item: where it goes and what changes on it (items in move order first). */
const groupByItem = (plan: PlacementPlan): ItemReviewGroup[] => {
    const groups = new Map<string, ItemReviewGroup>()
    const groupFor = (item: PlacementItemRef) => {
        const existing = groups.get(item.uid)
        if (existing) return existing
        const created: ItemReviewGroup = { item, moves: [], changes: [] }
        groups.set(item.uid, created)
        return created
    }
    plan.moves.forEach(move => groupFor(move.item).moves.push(move))
    plan.itemChanges.forEach(({ item, changes }) => groupFor(item).changes.push(...changes))
    return [...groups.values()]
}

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
    const itemGroups = plan ? groupByItem(plan) : []
    const itemTitle = (item: PlacementItemRef) => {
        const name = item.catalogueName ?? item.name ?? fm({ id: labels.unnamedItem })
        if (item.eun) return fm({ id: labels.itemLabel }, { name, eun: item.eun })
        if (item.serialNumber) {
            return fm({ id: labels.itemLabelSerial }, { name, serial: item.serialNumber })
        }
        return fm({ id: labels.itemLabelNoEun }, { name })
    }
    // same gate as the confirm (placementConfirm): no soft lock → no warning
    const showOutsideWarning = isFeatureEnabled('enableTeamResponsibility')

    return (
        <div className="space-y-4" data-testid="placement-review-step">
            {plan && (
                <div className="space-y-4 rounded-md border bg-muted/20 p-3">
                    {!hasAnyChange(plan) && <p className="text-sm">{fm({ id: labels.nothing })}</p>}
                    {itemGroups.length > 0 && (
                        <ReviewSection title={fm({ id: labels.moves })} testId="review-moves">
                            {itemGroups.map(({ item, moves, changes }) => (
                                <li
                                    key={item.uid}
                                    className="space-y-0.5 py-1"
                                    data-testid={`review-item-${item.uid}`}
                                >
                                    <p className="font-semibold">{itemTitle(item)}</p>
                                    {moves.map(move => (
                                        <p key={move.operation} className="pl-3">
                                            {fm(
                                                { id: labels.move },
                                                {
                                                    from: move.from ? systemLabel(move.from) : empty,
                                                    to: systemLabel(move.to),
                                                },
                                            )}
                                        </p>
                                    ))}
                                    {changes.map(change => (
                                        <p
                                            key={change.field}
                                            className="pl-3 text-muted-foreground"
                                        >
                                            {fm(
                                                { id: labels.fieldChange },
                                                {
                                                    field: FIELD_LABELS[change.field]
                                                        ? fm({ id: FIELD_LABELS[change.field] })
                                                        : change.field,
                                                    from: valueName(change.oldValue),
                                                    to: valueName(change.newValue),
                                                },
                                            )}
                                        </p>
                                    ))}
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
                                            name: systemLabel(created.system),
                                            parent: systemLabel(created.parent),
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
                                              { name: systemLabel(deleted.system) },
                                          )
                                        : systemLabel(deleted.system)}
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
                                            spare: systemLabel(link.spareSystem),
                                            system: systemLabel(link.coveredSystem),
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

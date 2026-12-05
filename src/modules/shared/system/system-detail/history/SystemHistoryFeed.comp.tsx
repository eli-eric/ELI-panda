import { UserX } from 'lucide-react'
import Link from 'next/link'
import type { FC, ReactNode } from 'react'
import type { IntlShape } from 'react-intl'
import { useIntl } from 'react-intl'

import { Badge } from '@/components/ui/badge'
import { message } from '@/i18n/src/messages'
import { cn } from '@/lib/utils'
import { useDefaultSystems } from '@/modules/shared/system/item-placement/hooks/useDefaultSystems'
import { systemLabel } from '@/modules/shared/system/item-placement/utils/placementLabels'
import { getRelationshipDirectionLabel } from '@/modules/systemHierarchy/types/graph'
import { getSystemHierarchyDetailPath } from '@/modules/systemHierarchy/utils/hierarchyLinks'
import { formatDate } from '@/utils/formatters'

import { getHistoryTypeVisual } from './historyFeed.visuals'
import { getFieldLabelKey } from './historyFieldLabels'
import type { PlacementHistoryChange } from './placementHistory'
import { getEffectiveHistoryType, parsePlacementChange } from './placementHistory'
import type { ChangeValue, FieldChangeEntry, HistoryResponse, RelationshipSnapshot } from './types'
import { HISTORY_TYPE } from './types'

interface SystemHistoryFeedProps {
    className?: string
    history?: HistoryResponse[]
}

export const SystemHistoryFeed: FC<SystemHistoryFeedProps> = ({ className, history }) => {
    const { formatMessage: fm } = useIntl()

    if (!history?.length) {
        return (
            <p className="text-sm text-muted-foreground">
                {fm({ id: message.systemHierarchy.history.noHistory })}
            </p>
        )
    }

    return (
        <ul
            className={cn(
                'overflow-hidden rounded-lg border border-border/70 bg-card/40',
                className,
            )}
        >
            {history.map(historyItem => (
                <HistoryFeedRow key={historyItem.uid} historyItem={historyItem} />
            ))}
        </ul>
    )
}

interface HistoryFeedRowProps {
    historyItem: HistoryResponse
}

const HistoryFeedRow: FC<HistoryFeedRowProps> = ({ historyItem }) => {
    const { formatMessage: fm } = useIntl()
    const historyType = getEffectiveHistoryType(historyItem)
    const visual = getHistoryTypeVisual(historyType)
    const Icon = visual.icon

    return (
        <li className="grid grid-cols-[auto_1fr_auto] gap-3 border-b border-border/60 px-3 py-2.5 last:border-b-0 hover:bg-accent/25">
            <div className="mt-0.5 flex size-7 items-center justify-center rounded-md bg-muted/70">
                <Icon className={cn('size-3.5', visual.iconClassName)} />
            </div>

            <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium leading-5 text-foreground">
                        {historyItem.changedBy}
                    </span>
                    <Badge
                        variant="outline"
                        className={cn(
                            'h-5 rounded px-1.5 text-[10px] font-medium tracking-wide uppercase',
                            visual.badgeClassName,
                        )}
                    >
                        {getHistoryTypeLabel(historyType, fm)}
                    </Badge>
                    {historyItem.outsideResponsibility && (
                        <Badge
                            variant="outline"
                            className="h-5 gap-1 rounded px-1.5 text-[10px] font-medium border-amber-300 bg-amber-500/10 text-amber-700 dark:border-amber-800 dark:text-amber-400"
                            data-testid="history-outside-responsibility"
                        >
                            <UserX className="size-3" />
                            {fm({ id: message.systemHierarchy.history.outsideResponsibility })}
                        </Badge>
                    )}
                </div>

                <p className="mt-0.5 break-words pr-2 text-sm leading-5 text-muted-foreground">
                    {renderHistoryMessage(historyItem, fm)}
                </p>
            </div>

            <time
                dateTime={historyItem.changedAt}
                className="pt-0.5 text-right text-xs leading-5 text-muted-foreground whitespace-nowrap"
            >
                {formatDate(historyItem.changedAt)}
            </time>
        </li>
    )
}

const getHistoryTypeLabel = (historyType: HISTORY_TYPE, fm: IntlShape['formatMessage']) => {
    switch (historyType) {
        case HISTORY_TYPE.GENERAL:
            return fm({ id: message.systemHierarchy.history.filters.general })
        case HISTORY_TYPE.ITEM:
            return fm({ id: message.systemHierarchy.history.filters.itemChanges })
        case HISTORY_TYPE.MOVE:
            return fm({ id: message.systemHierarchy.history.filters.moves })
        case HISTORY_TYPE.ITEM_MOVE:
            return fm({ id: message.systemHierarchy.history.filters.itemMoves })
        default:
            return fm({ id: message.systemHierarchy.history.filters.all })
    }
}

const formatChangeValue = (value: ChangeValue | null, fm: IntlShape['formatMessage']): string => {
    if (value === null || value === undefined)
        return fm({ id: message.systemHierarchy.history.diff.emptyValue })
    if (Array.isArray(value)) {
        return value.length
            ? value.map(item => item.name).join(', ')
            : fm({ id: message.systemHierarchy.history.diff.emptyValue })
    }
    if (typeof value === 'object') return value.name
    return String(value)
}

const resolveFieldLabel = (entry: FieldChangeEntry, fm: IntlShape['formatMessage']): string => {
    if (entry.type === 'relationship') {
        const snapshot = (entry.newValue ?? entry.oldValue) as RelationshipSnapshot | null
        const labelId = snapshot
            ? getRelationshipDirectionLabel(entry.field, snapshot.direction)
            : undefined
        return labelId ? fm({ id: labelId }) : entry.field
    }
    const labelKey = getFieldLabelKey(entry.field)
    return labelKey ? fm({ id: labelKey }) : entry.field
}

interface FieldDiffProps {
    entry: FieldChangeEntry
    fm: IntlShape['formatMessage']
}

const diffValues = { b: (chunks: ReactNode) => <strong>{chunks}</strong> }

// A relationship entry is an add (newValue) or a removal (oldValue) of one edge.
const RelationshipDiff: FC<FieldDiffProps> = ({ entry, fm }) => {
    const relation = resolveFieldLabel(entry, fm)
    const added = entry.newValue as RelationshipSnapshot | null
    const removed = entry.oldValue as RelationshipSnapshot | null
    const target = added ?? removed
    if (!target) return null
    return (
        <span>
            {fm(
                {
                    id: added
                        ? message.systemHierarchy.history.diff.relationshipAdded
                        : message.systemHierarchy.history.diff.relationshipRemoved,
                },
                { ...diffValues, relation, name: target.name },
            )}
        </span>
    )
}

// '' is what older create audits stored as the "before" name — not a real value
const hasChangeValue = (value: FieldChangeEntry['oldValue'] | undefined) =>
    value !== null && value !== undefined && value !== ''

// INSERT / CREATE audits describe the initial state, never a change from something
const isCreateAction = (action: string) => action === 'INSERT' || action === 'CREATE'

const placementLabels = message.itemPlacement.history

// "Item EUN … (catalogue) moved in from <A>" / "moved out to <B>", linked to the counterpart
const PlacementDiff: FC<{ change: PlacementHistoryChange; fm: IntlShape['formatMessage'] }> = ({
    change,
    fm,
}) => {
    const { direction, item, counterpart } = change
    const values = {
        // one <b> per placement message, so a static key is unique
        b: (chunks: ReactNode) => <strong key="eun">{chunks}</strong>,
        // identifier: EUN, else serial number — never the uid
        eun:
            item.eun ??
            (item.serialNumber
                ? fm({ id: placementLabels.serial }, { serial: item.serialNumber })
                : fm({ id: placementLabels.unknownEun })),
        catalogue:
            item.catalogueName ?? item.name ?? fm({ id: placementLabels.unknownCatalogue }),
    }
    const isIn = direction === 'IN'
    if (!counterpart) {
        return (
            <span data-testid="history-placement">
                {fm(
                    {
                        id: isIn
                            ? placementLabels.movedInNoSource
                            : placementLabels.movedOutNoTarget,
                    },
                    values,
                )}
            </span>
        )
    }
    return (
        <span data-testid="history-placement">
            {fm({ id: isIn ? placementLabels.movedIn : placementLabels.movedOut }, values)}{' '}
            {counterpart.container ? (
                <ContainerLink kind={counterpart.container} />
            ) : (
                <SystemLink
                    detail={{
                        systemUid: counterpart.uid,
                        systemName: systemLabel(counterpart),
                        direction,
                    }}
                />
            )}
        </span>
    )
}

// Per-item Stock/Trash subsystems are soft-deleted once emptied: show "Stock" / "Trash" and
// link the facility's configured container instead.
const ContainerLink: FC<{ kind: 'STOCK' | 'TRASH' }> = ({ kind }) => {
    const { formatMessage: fm } = useIntl()
    const { data: defaults } = useDefaultSystems()
    const label = fm({ id: message.itemPlacement.container[kind] })
    const container = kind === 'STOCK' ? defaults?.stock : defaults?.trash
    if (!container) return <span className="font-medium">{label}</span>
    return <SystemLink detail={{ systemUid: container.uid, systemName: label, direction: 'IN' }} />
}

const FieldDiff: FC<FieldDiffProps & { isCreate?: boolean }> = ({ entry, fm, isCreate }) => {
    const placement = parsePlacementChange(entry)
    if (placement) return <PlacementDiff change={placement} fm={fm} />
    if (entry.type === 'relationship') return <RelationshipDiff entry={entry} fm={fm} />
    const field = resolveFieldLabel(entry, fm)
    const hasOld = !isCreate && hasChangeValue(entry.oldValue)
    const hasNew = hasChangeValue(entry.newValue)

    if (!hasNew && hasOld) {
        return (
            <span>
                {fm({ id: message.systemHierarchy.history.diff.cleared }, { ...diffValues, field })}
            </span>
        )
    }

    if (!hasOld && hasNew) {
        return (
            <span>
                {fm(
                    { id: message.systemHierarchy.history.diff.set },
                    {
                        ...diffValues,
                        field,
                        newValue: formatChangeValue(entry.newValue, fm),
                    },
                )}
            </span>
        )
    }

    return (
        <span>
            {fm(
                { id: message.systemHierarchy.history.diff.changed },
                {
                    ...diffValues,
                    field,
                    oldValue: formatChangeValue(entry.oldValue, fm),
                    newValue: formatChangeValue(entry.newValue, fm),
                },
            )}
        </span>
    )
}

const renderHistoryMessage = (
    historyItem: HistoryResponse,
    fm: IntlShape['formatMessage'],
): ReactNode => {
    const { action, detail, historyType, changes } = historyItem
    const isCreate = isCreateAction(action)

    if (changes?.length || isCreate) {
        return (
            <span className="flex flex-col gap-0.5">
                {isCreate && (
                    <span className="font-medium" data-testid="history-created">
                        {fm({ id: message.systemHierarchy.history.diff.created })}
                    </span>
                )}
                {changes?.map((entry, idx) => (
                    <FieldDiff
                        key={`${entry.field}-${idx}`}
                        entry={entry}
                        fm={fm}
                        isCreate={isCreate}
                    />
                ))}
            </span>
        )
    }

    switch (historyType) {
        case HISTORY_TYPE.GENERAL:
            return `made ${action}`
        case HISTORY_TYPE.ITEM:
            return (
                <>
                    {fm({ id: message.common.systemItem.movedItemTo })}{' '}
                    <SystemLink detail={detail} />
                </>
            )
        case HISTORY_TYPE.MOVE:
            if (detail.direction === 'IN') {
                return (
                    <>
                        {fm({ id: message.common.systemItem.movedThe })}{' '}
                        <SystemLink detail={detail} />{' '}
                        {fm({ id: message.common.systemItem.fromUnderThatSystem })}
                    </>
                )
            }

            return (
                <>
                    {fm({ id: message.common.systemItem.thisSystemWasMovedFrom })}{' '}
                    <SystemLink detail={detail} />
                </>
            )
        case HISTORY_TYPE.ITEM_MOVE:
            return (
                <>
                    {detail.direction === 'IN'
                        ? fm({ id: message.common.systemItem.movedItemFrom })
                        : fm({ id: message.common.systemItem.movedItemTo })}{' '}
                    <SystemLink detail={detail} />
                </>
            )
        default:
            return null
    }
}

interface SystemLinkProps {
    detail: HistoryResponse['detail']
}

const SystemLink: FC<SystemLinkProps> = ({ detail }) => {
    return (
        <Link
            href={getSystemHierarchyDetailPath(detail.systemUid)}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary underline-offset-2 hover:underline"
        >
            {detail.systemName}
        </Link>
    )
}

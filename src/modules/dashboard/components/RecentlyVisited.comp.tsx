import { formatDistance } from 'date-fns'
import type { LucideIcon } from 'lucide-react'
import { History, Layers, LayoutGrid, ShoppingCart } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { useIntl } from 'react-intl'

import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { message } from '@/i18n/src/messages'
import type { RecentVisit, RecentVisits, RecentVisitType } from '@/modules/shared/recentVisits'
import { getRecentVisitPath, RECENT_VISIT_TYPES } from '@/modules/shared/recentVisits'

const messages = message.dashboardPage.recentlyVisited

/** Entries shown per column (storage keeps more). */
export const RECENT_VISITS_SHOWN = 5

interface ColumnConfig {
    type: RecentVisitType
    titleId: string
    emptyId: string
    Icon: LucideIcon
}

const COLUMNS: ColumnConfig[] = [
    {
        type: RECENT_VISIT_TYPES.SYSTEM,
        titleId: messages.systems,
        emptyId: messages.emptySystems,
        Icon: LayoutGrid,
    },
    {
        type: RECENT_VISIT_TYPES.ORDER,
        titleId: messages.orders,
        emptyId: messages.emptyOrders,
        Icon: ShoppingCart,
    },
    {
        type: RECENT_VISIT_TYPES.CATALOGUE_ITEM,
        titleId: messages.catalogue,
        emptyId: messages.emptyCatalogue,
        Icon: Layers,
    },
]

const hasAnyVisit = (visits: RecentVisits): boolean =>
    Object.values(visits).some(list => list.length > 0)

interface EntryProps {
    type: RecentVisitType
    visit: RecentVisit
    now: number
}

const RecentVisitEntry: FC<EntryProps> = ({ type, visit, now }) => (
    <li>
        <Link
            href={getRecentVisitPath(type, visit.uid)}
            data-testid={`recent-visit-${type}-${visit.uid}`}
            className="flex flex-col gap-0.5 rounded-md px-2 py-1.5 transition-colors hover:bg-accent"
        >
            <span className="truncate text-sm font-medium">{visit.name}</span>
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
                {visit.code && <span className="truncate font-mono">{visit.code}</span>}
                <span className="ml-auto shrink-0">
                    {formatDistance(visit.visitedAt, now, { addSuffix: true })}
                </span>
            </span>
        </Link>
    </li>
)

interface ColumnProps {
    column: ColumnConfig
    visits: RecentVisit[]
    now: number
}

const RecentVisitsColumn: FC<ColumnProps> = ({ column, visits, now }) => {
    const { formatMessage: fm } = useIntl()
    const { type, titleId, emptyId, Icon } = column

    return (
        <section data-testid={`recent-visits-column-${type}`} className="min-w-0 space-y-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                <Icon className="size-4" />
                {fm({ id: titleId })}
            </h3>
            {visits.length === 0 ? (
                <p
                    data-testid={`recent-visits-empty-${type}`}
                    className="px-2 py-1.5 text-sm text-muted-foreground"
                >
                    {fm({ id: emptyId })}
                </p>
            ) : (
                <ul className="space-y-0.5">
                    {visits.slice(0, RECENT_VISITS_SHOWN).map(visit => (
                        <RecentVisitEntry key={visit.uid} type={type} visit={visit} now={now} />
                    ))}
                </ul>
            )}
        </section>
    )
}

interface RecentlyVisitedProps {
    visits: RecentVisits
    onClear: () => void
    /** injectable for tests; defaults to render time */
    now?: number
}

export const RecentlyVisited: FC<RecentlyVisitedProps> = ({ visits, onClear, now = Date.now() }) => {
    const { formatMessage: fm } = useIntl()

    return (
        <Card data-testid="recently-visited">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <History className="size-5 text-primary" />
                    {fm({ id: messages.title })}
                </CardTitle>
                {hasAnyVisit(visits) && (
                    <CardAction>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={onClear}
                            data-testid="recent-visits-clear"
                        >
                            {fm({ id: messages.clear })}
                        </Button>
                    </CardAction>
                )}
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {COLUMNS.map(column => (
                    <RecentVisitsColumn
                        key={column.type}
                        column={column}
                        visits={visits[column.type]}
                        now={now}
                    />
                ))}
            </CardContent>
        </Card>
    )
}

import { BarChart3, ChevronDown } from 'lucide-react'
import type { FC } from 'react'
import { useIntl } from 'react-intl'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { message } from '@/i18n/src/messages'
import { cn } from '@/lib/utils'
import { CatalogueStatisticsContainer } from '@/modules/catalogueItem/components/statistics/CatalogueStatistics.cont'

import { useDashboardLayoutStore } from '../store/useDashboardLayoutStore'

/** Collapsed by default; the statistics only mount (and fetch) once opened. */
export const CatalogueStatisticsSection: FC = () => {
    const { formatMessage: fm } = useIntl()
    const isOpen = useDashboardLayoutStore(state => state.isStatisticsOpen)
    const setOpen = useDashboardLayoutStore(state => state.setStatisticsOpen)

    return (
        <Collapsible open={isOpen} onOpenChange={setOpen} asChild>
            <Card data-testid="catalogue-statistics-section">
                <CardHeader>
                    <CollapsibleTrigger
                        data-testid="catalogue-statistics-toggle"
                        className="flex w-full items-center gap-2 text-left"
                    >
                        <BarChart3 className="size-5 text-primary" />
                        <CardTitle className="flex-1">
                            {fm({ id: message.dashboardPage.catalogueStatistics })}
                        </CardTitle>
                        <ChevronDown
                            className={cn(
                                'size-4 text-muted-foreground transition-transform',
                                isOpen && 'rotate-180',
                            )}
                        />
                    </CollapsibleTrigger>
                </CardHeader>
                <CollapsibleContent>
                    <CardContent className="px-0">
                        {/* the statistics bring their own card — flatten it into this one */}
                        {isOpen && (
                            <CatalogueStatisticsContainer className="border-0 py-0 shadow-none" />
                        )}
                    </CardContent>
                </CollapsibleContent>
            </Card>
        </Collapsible>
    )
}

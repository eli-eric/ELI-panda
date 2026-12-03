import { Compass } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { useIntl } from 'react-intl'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { message } from '@/i18n/src/messages'
import type { QuickNavItem } from '@/lib/navigation/quickNav'

const toTestId = (title: string): string => `quick-nav-${title.toLowerCase().replace(/\s+/g, '-')}`

interface QuickNavigationProps {
    items: QuickNavItem[]
}

export const QuickNavigation: FC<QuickNavigationProps> = ({ items }) => {
    const { formatMessage: fm } = useIntl()

    if (items.length === 0) return null

    return (
        <Card data-testid="quick-navigation">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Compass className="size-5 text-primary" />
                    {fm({ id: message.dashboardPage.quickNavigation })}
                </CardTitle>
            </CardHeader>
            <CardContent>
                <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                    {items.map(({ url, title, labelId, icon: Icon }) => (
                        <Link
                            key={url}
                            href={url}
                            data-testid={toTestId(title)}
                            className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium transition-colors hover:border-primary/50 hover:bg-accent"
                        >
                            {Icon && <Icon className="size-4 shrink-0 text-primary" />}
                            <span className="truncate">{fm({ id: labelId })}</span>
                        </Link>
                    ))}
                </nav>
            </CardContent>
        </Card>
    )
}

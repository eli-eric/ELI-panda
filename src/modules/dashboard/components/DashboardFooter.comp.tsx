import { LifeBuoy } from 'lucide-react'
import type { FC } from 'react'
import { useIntl } from 'react-intl'

import { message } from '@/i18n/src/messages'

export const SUPPORT_FEEDBACK_MAILTO = 'mailto:jiri.svacha@eli-beams.eu'

export const DashboardFooter: FC = () => {
    const { formatMessage: fm } = useIntl()

    return (
        <footer
            data-testid="dashboard-footer"
            className="flex justify-center border-t border-border pt-4 text-sm text-muted-foreground"
        >
            <a
                href={SUPPORT_FEEDBACK_MAILTO}
                data-testid="dashboard-support-link"
                className="inline-flex items-center gap-1.5 hover:text-primary hover:underline"
            >
                <LifeBuoy className="size-4" />
                {fm({ id: message.dashboardPage.supportFeedback })}
            </a>
        </footer>
    )
}

import { BookOpen, LifeBuoy } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { useIntl } from 'react-intl'

import { message } from '@/i18n/src/messages'
import { PATH } from '@/types/constants/paths'

export const SUPPORT_FEEDBACK_MAILTO = 'mailto:jiri.svacha@eli-beams.eu'

const FOOTER_LINK_CLASS = 'inline-flex items-center gap-1.5 hover:text-primary hover:underline'

export const DashboardFooter: FC = () => {
    const { formatMessage: fm } = useIntl()

    return (
        <footer
            data-testid="dashboard-footer"
            className="flex flex-wrap justify-center gap-x-6 gap-y-2 border-t border-border pt-4 text-sm text-muted-foreground"
        >
            <Link
                href={PATH.HELP}
                data-testid="dashboard-user-manual-link"
                className={FOOTER_LINK_CLASS}
            >
                <BookOpen className="size-4" />
                {fm({ id: message.dashboardPage.userManual })}
            </Link>
            <a
                href={SUPPORT_FEEDBACK_MAILTO}
                data-testid="dashboard-support-link"
                className={FOOTER_LINK_CLASS}
            >
                <LifeBuoy className="size-4" />
                {fm({ id: message.dashboardPage.supportFeedback })}
            </a>
        </footer>
    )
}

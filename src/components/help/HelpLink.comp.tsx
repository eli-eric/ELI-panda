import { CircleHelp } from 'lucide-react'
import type { FC } from 'react'
import { useIntl } from 'react-intl'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { message } from '@/i18n/src/messages'
import { cn } from '@/lib/utils'

import { HELP_TOPICS, type HelpTopic } from './helpTopics'

interface Props {
    topic: HelpTopic
    className?: string
}

/** "?" icon button that opens the user-manual page for `topic` in a new tab. */
export const HelpLink: FC<Props> = ({ topic, className }) => {
    const { formatMessage: fm } = useIntl()
    const label = fm({ id: message.common.helpLink.openUserManual })

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button
                    asChild
                    variant="ghost"
                    size="icon"
                    className={cn('size-8 shrink-0 text-muted-foreground', className)}
                >
                    <a
                        href={HELP_TOPICS[topic]}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={label}
                        data-testid="help-link"
                    >
                        <CircleHelp className="size-4" />
                    </a>
                </Button>
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
        </Tooltip>
    )
}

import Link from 'next/link'
import type { FC } from 'react'
import { FormattedMessage, useIntl } from 'react-intl'

import { message } from '@/i18n/src/messages'
import { cn } from '@/lib/utils'

import type { HelpNavItem, HelpNavTree } from '../utils/helpNav'

interface Props {
    nav: HelpNavTree
    currentHref: string
}

const isActive = (item: HelpNavItem, currentHref: string): boolean => item.href === currentHref

const isWithinSection = (section: HelpNavItem, currentHref: string): boolean =>
    isActive(section, currentHref) || currentHref.startsWith(`${section.href}/`)

const NavLink: FC<{ item: HelpNavItem; currentHref: string; className?: string }> = ({
    item,
    currentHref,
    className,
}) => (
    <Link
        href={item.href}
        aria-current={isActive(item, currentHref) ? 'page' : undefined}
        data-testid="help-nav-link"
        className={cn(
            'block rounded-md px-2 py-1 text-sm text-muted-foreground hover:bg-accent hover:text-foreground',
            isActive(item, currentHref) && 'bg-accent font-medium text-foreground',
            className,
        )}
    >
        {item.title}
    </Link>
)

const SectionTitle: FC<{ id: string }> = ({ id }) => (
    <p className="px-2 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <FormattedMessage id={id} />
    </p>
)

/** Left navigation of the user manual, built from the `docs/user-guide` folder structure. */
export const HelpNav: FC<Props> = ({ nav, currentHref }) => {
    const { formatMessage: fm } = useIntl()

    return (
        <nav data-testid="help-nav" aria-label={fm({ id: message.helpPage.navLabel })}>
            <SectionTitle id={message.helpPage.general} />
            {nav.general.map(item => (
                <NavLink key={item.href} item={item} currentHref={currentHref} />
            ))}
            <SectionTitle id={message.helpPage.modules} />
            <ul className="space-y-0.5">
                {nav.modules.map(section => (
                    <li key={section.href}>
                        <NavLink item={section} currentHref={currentHref} />
                        {isWithinSection(section, currentHref) && section.items.length > 0 && (
                            <ul className="ml-3 border-l border-border pl-2">
                                {section.items.map(item => (
                                    <li key={item.href}>
                                        <NavLink
                                            item={item}
                                            currentHref={currentHref}
                                            className="text-xs"
                                        />
                                    </li>
                                ))}
                            </ul>
                        )}
                    </li>
                ))}
            </ul>
        </nav>
    )
}

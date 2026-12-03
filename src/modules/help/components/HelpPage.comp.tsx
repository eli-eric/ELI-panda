import { BookOpen } from 'lucide-react'
import type { FC } from 'react'
import { FormattedMessage } from 'react-intl'

import { SidebarTrigger } from '@/components/ui/sidebar'
import { message } from '@/i18n/src/messages'

import type { HelpNavItem, HelpNavTree } from '../utils/helpNav'
import { HelpBreadcrumb } from './HelpBreadcrumb.comp'
import { HelpMarkdown } from './HelpMarkdown.comp'
import { HelpNav } from './HelpNav.comp'

export interface HelpPageProps {
    docPath: string
    markdown: string
    nav: HelpNavTree
    breadcrumb: HelpNavItem[]
}

const currentHrefOf = (breadcrumb: HelpNavItem[]): string => breadcrumb.at(-1)?.href ?? ''

/** User manual layout: header with breadcrumb, left nav (collapsible on mobile), Markdown body. */
export const HelpPage: FC<HelpPageProps> = ({ docPath, markdown, nav, breadcrumb }) => {
    const currentHref = currentHrefOf(breadcrumb)

    return (
        <main data-testid="help-page" className="flex-1 min-h-0 w-full">
            <header className="sticky top-0 z-10 border-b bg-background">
                <div className="flex items-center gap-3 px-4 py-2">
                    <SidebarTrigger />
                    <BookOpen className="size-4 shrink-0 text-muted-foreground" />
                    <HelpBreadcrumb items={breadcrumb} />
                </div>
            </header>
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 lg:flex-row lg:px-8">
                <details
                    key={currentHref}
                    data-testid="help-nav-mobile"
                    className="rounded-md border border-border lg:hidden"
                >
                    <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
                        <FormattedMessage id={message.helpPage.contents} />
                    </summary>
                    <div className="px-1 pb-2">
                        <HelpNav nav={nav} currentHref={currentHref} />
                    </div>
                </details>
                <aside className="hidden w-64 shrink-0 lg:block">
                    <div className="sticky top-16 max-h-[calc(100vh-5rem)] overflow-y-auto pr-2">
                        <HelpNav nav={nav} currentHref={currentHref} />
                    </div>
                </aside>
                <article className="min-w-0 flex-1">
                    <HelpMarkdown markdown={markdown} docPath={docPath} />
                </article>
            </div>
        </main>
    )
}

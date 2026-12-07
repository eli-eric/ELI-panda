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
    docPaths: string[]
    markdown: string
    nav: HelpNavTree
    breadcrumb: HelpNavItem[]
}

const currentHrefOf = (breadcrumb: HelpNavItem[]): string => breadcrumb.at(-1)?.href ?? ''

/**
 * User manual layout: header with breadcrumb, left nav (collapsible on mobile), Markdown body.
 * `SidebarInset` is `overflow-hidden`, so the page is viewport-high and scrolls in its own
 * container — that keeps the header fixed and lets the desktop nav stick.
 */
export const HelpPage: FC<HelpPageProps> = ({ docPath, docPaths, markdown, nav, breadcrumb }) => {
    const currentHref = currentHrefOf(breadcrumb)

    return (
        <main data-testid="help-page" className="flex h-dvh w-full flex-col overflow-hidden">
            <header className="shrink-0 border-b bg-background">
                <div className="flex items-center gap-3 px-4 py-2">
                    <SidebarTrigger />
                    <BookOpen className="size-4 shrink-0 text-muted-foreground" />
                    <HelpBreadcrumb items={breadcrumb} />
                </div>
            </header>
            <div
                // new page → start at the top of the scroll container
                key={currentHref}
                data-testid="help-scroll-container"
                className="min-h-0 flex-1 overflow-y-auto"
            >
                <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 lg:flex-row lg:px-8">
                    <details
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
                    <aside data-testid="help-nav-desktop" className="hidden w-64 shrink-0 lg:block">
                        <div className="sticky top-0 max-h-[calc(100dvh-6rem)] overflow-y-auto pr-2">
                            <HelpNav nav={nav} currentHref={currentHref} />
                        </div>
                    </aside>
                    <article className="min-w-0 flex-1">
                        <HelpMarkdown markdown={markdown} docPath={docPath} docPaths={docPaths} />
                    </article>
                </div>
            </div>
        </main>
    )
}

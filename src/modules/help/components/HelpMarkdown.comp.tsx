import Link from 'next/link'
import { type ComponentProps, type FC, useMemo } from 'react'
import { useIntl } from 'react-intl'
import ReactMarkdown from 'react-markdown'
import rehypeSlug from 'rehype-slug'
import remarkGfm from 'remark-gfm'

import { message } from '@/i18n/src/messages'

import { resolveHelpImageSrc } from '../utils/helpContent'
import { type HasHelpDoc, resolveHelpHref } from '../utils/helpPaths'

interface Props {
    markdown: string
    /** Path of the rendered doc relative to `docs/user-guide/`, used to resolve relative links. */
    docPath: string
    /** All rendered doc paths; links to anything else render as plain text. */
    docPaths: string[]
}

type AnchorProps = ComponentProps<'a'> & { node?: unknown }
type ImageProps = ComponentProps<'img'> & { node?: unknown }

const HelpAnchor: FC<AnchorProps & { docPath: string; hasDoc: HasHelpDoc }> = ({
    href = '',
    children,
    docPath,
    hasDoc,
}) => {
    const { formatMessage: fm } = useIntl()
    const target = resolveHelpHref(href, docPath, hasDoc)

    switch (target.kind) {
        case 'internal':
            return <Link href={target.href}>{children}</Link>
        case 'anchor':
            return <a href={target.href}>{children}</a>
        case 'external':
            return (
                <a href={target.href} target="_blank" rel="noopener noreferrer">
                    {children}
                </a>
            )
        default:
            return (
                <span
                    data-testid="help-unavailable-link"
                    title={fm({ id: message.helpPage.unavailableLink })}
                >
                    {children}
                </span>
            )
    }
}

const HelpImage: FC<ImageProps & { docPath: string }> = ({ src, alt, docPath }) => {
    const resolvedSrc = typeof src === 'string' ? resolveHelpImageSrc(src, docPath) : null
    if (!resolvedSrc) return null

    return (
        // eslint-disable-next-line @next/next/no-img-element -- screenshot sizes are unknown at build time
        <img
            src={resolvedSrc}
            alt={alt ?? ''}
            loading="lazy"
            data-testid="help-image"
            className="h-auto max-w-full rounded-md border border-border"
        />
    )
}

const HelpTable: FC<ComponentProps<'table'>> = ({ children }) => (
    <div className="overflow-x-auto" data-testid="help-table">
        <table>{children}</table>
    </div>
)

/** Renders a user-guide Markdown page; links and images are rewritten for the app. */
export const HelpMarkdown: FC<Props> = ({ markdown, docPath, docPaths }) => {
    const hasDoc = useMemo<HasHelpDoc>(() => {
        const known = new Set(docPaths)
        return candidate => known.has(candidate)
    }, [docPaths])

    return (
        <div
            data-testid="help-content"
            className="prose prose-sm sm:prose-base dark:prose-invert max-w-none prose-headings:scroll-mt-4 prose-a:text-primary prose-pre:overflow-x-auto prose-img:my-4 prose-table:my-0 prose-th:text-left"
        >
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeSlug]}
                components={{
                    a: props => <HelpAnchor {...props} docPath={docPath} hasDoc={hasDoc} />,
                    img: props => <HelpImage {...props} docPath={docPath} />,
                    table: HelpTable,
                }}
            >
                {markdown}
            </ReactMarkdown>
        </div>
    )
}

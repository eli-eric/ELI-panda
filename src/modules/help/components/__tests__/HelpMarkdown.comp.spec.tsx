import { render, screen } from '@testing-library/react'
import { IntlProvider } from 'react-intl'

import { messages } from '@/i18n/src/messages'

import { HelpMarkdown } from '../HelpMarkdown.comp'

const DOC_PATH = 'orders/workflows/adding-order-lines.md'
const DOC_PATHS = ['README.md', 'orders/README.md', 'orders/workflows/marking-delivered.md']

const renderMarkdown = (markdown: string) =>
    render(
        <IntlProvider locale="en" messages={messages.en}>
            <HelpMarkdown markdown={markdown} docPath={DOC_PATH} docPaths={DOC_PATHS} />
        </IntlProvider>,
    )

describe('HelpMarkdown', () => {
    it('renders raw HTML as text, never as elements', () => {
        const { container } = renderMarkdown('Hello <script>alert(1)</script> <b>bold</b>')

        expect(container.querySelector('script')).toBeNull()
        expect(container.querySelector('b')).toBeNull()
    })

    it('rewrites relative doc links to /help routes, keeping anchors', () => {
        renderMarkdown(
            '[Back](../README.md#access--responsibilities) [Next](./marking-delivered.md)',
        )

        expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
            'href',
            '/help/orders#access--responsibilities',
        )
        expect(screen.getByRole('link', { name: 'Next' })).toHaveAttribute(
            'href',
            '/help/orders/workflows/marking-delivered',
        )
    })

    it('turns javascript:, outside-guide and missing-doc links into plain text', () => {
        renderMarkdown(
            '[Evil](javascript:alert(1)) [Tech](../../../technical/x.md) [Gone](./missing.md)',
        )

        expect(screen.queryAllByRole('link')).toHaveLength(0)
        const unavailable = screen.getAllByTestId('help-unavailable-link')
        expect(unavailable.map(node => node.textContent)).toEqual(['Evil', 'Tech', 'Gone'])
        expect(unavailable[0]).toHaveAttribute(
            'title',
            'This page is not part of the in-app user manual',
        )
    })

    it('opens external links in a new tab with noopener', () => {
        renderMarkdown('[Web](https://example.com)')

        const link = screen.getByRole('link', { name: 'Web' })
        expect(link).toHaveAttribute('target', '_blank')
        expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
    })

    it('resolves guide images and drops unsafe ones', () => {
        renderMarkdown('![List](../images/orders-list.png) ![Bad](../../../../etc/images/x.png)')

        const images = screen.getAllByTestId('help-image')
        expect(images).toHaveLength(1)
        expect(images[0]).toHaveAttribute('src', '/help-images/orders/images/orders-list.png')
        expect(images[0]).toHaveAttribute('alt', 'List')
    })

    it('adds heading anchors and wraps tables for horizontal scroll', () => {
        renderMarkdown('## Access & Responsibilities\n\n| a | b |\n|---|---|\n| 1 | 2 |')

        expect(screen.getByRole('heading', { name: 'Access & Responsibilities' })).toHaveAttribute(
            'id',
            'access--responsibilities',
        )
        expect(screen.getByTestId('help-table').querySelector('table')).not.toBeNull()
    })

    it('renders mermaid blocks as plain code', () => {
        const { container } = renderMarkdown('```mermaid\ngraph TD; A-->B\n```')

        expect(container.querySelector('pre code')?.textContent).toContain('graph TD; A-->B')
    })
})

import { resolveHelpImageSrc, stripPlaceholders } from '../helpContent'

describe('stripPlaceholders', () => {
    it('drops a placeholder paragraph', () => {
        const markdown = [
            'Before.',
            '',
            '[SCREENSHOT PLACEHOLDER: Dashboard with Recently visited]',
            '',
            'After.',
        ].join('\n')

        expect(stripPlaceholders(markdown)).toBe(['Before.', '', '', 'After.'].join('\n'))
    })

    it('drops placeholder code spans, also indented inside list items', () => {
        const markdown = [
            '1. Open Zones.',
            '   `[SCREENSHOT PLACEHOLDER: Zones list with seven rows]`',
            '`[VIDEO PLACEHOLDER: 50s end-to-end — open Zones]`',
            '2. Done.',
        ].join('\n')

        expect(stripPlaceholders(markdown)).toBe(['1. Open Zones.', '2. Done.'].join('\n'))
    })

    it.each([
        '> [SCREENSHOT PLACEHOLDER: quoted]',
        '> `[VIDEO PLACEHOLDER: quoted code]`',
        '- [SCREENSHOT PLACEHOLDER: bullet]',
        '  * `[SCREENSHOT PLACEHOLDER: nested bullet]`',
        '3. [VIDEO PLACEHOLDER: numbered]',
        '> - [SCREENSHOT PLACEHOLDER: bullet in quote]',
    ])('drops %s', line => {
        expect(stripPlaceholders(['Keep.', line, 'Also keep.'].join('\n'))).toBe(
            ['Keep.', 'Also keep.'].join('\n'),
        )
    })

    it('keeps sentences that only mention placeholders', () => {
        const markdown =
            '- **Videos** are still `[SCREENSHOT PLACEHOLDER: …]` / `[VIDEO PLACEHOLDER: …]` boxes.'

        expect(stripPlaceholders(markdown)).toBe(markdown)
    })

    it('keeps placeholders inside fenced code blocks', () => {
        const markdown = ['```', '[SCREENSHOT PLACEHOLDER: example]', '```'].join('\n')

        expect(stripPlaceholders(markdown)).toBe(markdown)
    })
})

describe('resolveHelpImageSrc', () => {
    it('maps a module image to its public copy', () => {
        expect(resolveHelpImageSrc('./images/orders-list.png', 'orders/README.md')).toBe(
            '/help-images/orders/images/orders-list.png',
        )
    })

    it('maps a workflow image one folder up', () => {
        expect(
            resolveHelpImageSrc(
                '../images/tree-expanded.png',
                'systemHierarchy/workflows/folders.md',
            ),
        ).toBe('/help-images/systemHierarchy/images/tree-expanded.png')
    })

    it('maps a root image', () => {
        expect(resolveHelpImageSrc('./images/dark-mode.png', 'getting-around.md')).toBe(
            '/help-images/images/dark-mode.png',
        )
    })

    it('passes absolute https images through', () => {
        expect(resolveHelpImageSrc('https://example.com/a.png', 'README.md')).toBe(
            'https://example.com/a.png',
        )
    })

    it.each([
        ['../../etc/passwd.png', 'README.md'],
        ['../../../../secret/images/x.png', 'orders/workflows/a.md'],
        ['./notes/x.png', 'orders/README.md'],
        ['./images/script.js', 'orders/README.md'],
        ['/etc/images/x.png', 'orders/README.md'],
        ['javascript:alert(1)', 'README.md'],
        ['data:image/png;base64,AAAA', 'README.md'],
    ])('rejects %s (from %s)', (src, docPath) => {
        expect(resolveHelpImageSrc(src, docPath)).toBeNull()
    })
})

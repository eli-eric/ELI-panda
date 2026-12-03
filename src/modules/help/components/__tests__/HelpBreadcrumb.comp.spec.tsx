import { render, screen } from '@testing-library/react'

import { BREADCRUMB } from '../__fixtures__/helpNav.fixtures'
import { HelpBreadcrumb } from '../HelpBreadcrumb.comp'

describe('HelpBreadcrumb', () => {
    it('links every ancestor and shows the current page as text', () => {
        render(<HelpBreadcrumb items={BREADCRUMB} />)

        const breadcrumb = screen.getByTestId('help-breadcrumb')
        const links = breadcrumb.querySelectorAll('a')
        expect(Array.from(links).map(link => link.getAttribute('href'))).toEqual([
            '/help',
            '/help/systemsMoving',
        ])
        expect(screen.getByText('Moving a system')).toHaveAttribute('aria-current', 'page')
    })

    it('shows a single crumb on the manual root', () => {
        render(<HelpBreadcrumb items={BREADCRUMB.slice(0, 1)} />)

        expect(screen.getByTestId('help-breadcrumb').querySelectorAll('a')).toHaveLength(0)
        expect(screen.getByText('ELI PANDA — user guide')).toHaveAttribute('aria-current', 'page')
    })
})

import { render, screen } from '@testing-library/react'

import { ExportButton } from '../export.button'

const mockUseQueryManager = jest.fn()
jest.mock('@/hooks/useQueryManager', () => ({
    __esModule: true,
    default: (...args: unknown[]) => mockUseQueryManager(...args),
}))

jest.mock('@/modules/shared/export/csv-export-button.cont', () => ({
    CsvExportButton: (props: any) => (
        <div
            data-testid="csv-export"
            data-endpoint={props.endpoint}
            data-file={props.fileName}
            data-query={JSON.stringify(props.query ?? null)}
        />
    ),
}))

describe('ExportButton', () => {
    it('exports the publications table with its current query via the shared CSV export', () => {
        const query = { search: 'laser', sorting: '[{"id":"name","desc":false}]' }
        mockUseQueryManager.mockReturnValue({ query })

        render(<ExportButton />)

        expect(mockUseQueryManager).toHaveBeenCalledWith('publications', undefined, true)
        const exportButton = screen.getByTestId('csv-export')
        expect(exportButton.dataset.endpoint).toBe('publicationsExport')
        expect(exportButton.dataset.file).toBe('publications.csv')
        expect(JSON.parse(exportButton.dataset.query!)).toEqual(query)
    })
})

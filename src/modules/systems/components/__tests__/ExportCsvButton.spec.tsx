import { render, screen } from '@testing-library/react'

import { ExportCsvButton } from '../ExportCsvButton'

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

describe('ExportCsvButton', () => {
    it('exports the systems table with its current query via the shared CSV export', () => {
        const query = { search: 'laser', sorting: '[{"id":"name","desc":false}]' }
        mockUseQueryManager.mockReturnValue({ query })

        render(<ExportCsvButton />)

        expect(mockUseQueryManager).toHaveBeenCalledWith('systems', undefined, true)
        const exportButton = screen.getByTestId('csv-export')
        expect(exportButton.dataset.endpoint).toBe('systemsExportCsv')
        expect(exportButton.dataset.file).toBe('systems.csv')
        expect(JSON.parse(exportButton.dataset.query!)).toEqual(query)
    })
})

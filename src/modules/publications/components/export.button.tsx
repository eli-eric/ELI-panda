import useQueryManager from '@/hooks/useQueryManager'
import { CsvExportButton } from '@/modules/shared/export/csv-export-button.cont'

export const ExportButton = () => {
    const { query } = useQueryManager('publications', undefined, true)

    return (
        <CsvExportButton endpoint="publicationsExport" query={query} fileName="publications.csv" />
    )
}

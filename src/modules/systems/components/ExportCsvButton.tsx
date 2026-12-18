import useQueryManager from '@/hooks/useQueryManager'
import { CsvExportButton } from '@/modules/shared/export/csv-export-button.cont'

export const ExportCsvButton = () => {
    const { query } = useQueryManager('systems', undefined, true)

    return <CsvExportButton endpoint="systemsExportCsv" query={query} fileName="systems.csv" />
}

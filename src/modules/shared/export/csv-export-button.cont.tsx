import { useIntl } from 'react-intl'

import { CSVButton } from '@/components/Buttons'
import { Tooltip } from '@/components/Tooltip'
import { message } from '@/i18n/src/messages'

import type { CsvExportOptions } from './useCsvExport'
import { useCsvExport } from './useCsvExport'

export const CsvExportButton = (props: CsvExportOptions) => {
    const { formatMessage: fm } = useIntl()
    const { exportCsv, isExporting } = useCsvExport(props)

    return (
        <Tooltip content={fm({ id: message.csvExport.tooltip })}>
            <div>
                <CSVButton
                    data-testid="csv-export-button"
                    onClick={exportCsv}
                    disabled={isExporting}
                />
            </div>
        </Tooltip>
    )
}

import { useMutation } from '@tanstack/react-query'
import { useIntl } from 'react-intl'
import { toast } from 'sonner'

import { message } from '@/i18n/src/messages'
import type { EndpointKey } from '@/utils/fetcher'
import { queryMutate } from '@/utils/fetcher'
import type { EndpointProps } from '@/utils/getEndpoints'

import { downloadBlob } from './downloadBlob'

const readAsText = (blob: Blob) =>
    new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result ?? ''))
        reader.onerror = () => reject(reader.error)
        reader.readAsText(blob)
    })

/** A login/proxy page answering 200 must not be saved as CSV (checks type and leading bytes). */
const isHtmlBlob = async (blob: Blob) => {
    if (blob.type.includes('html')) return true
    const head = await readAsText(blob.slice(0, 64))
    return head.replace(/^\uFEFF/, '').trimStart().startsWith('<')
}

export interface CsvExportOptions {
    endpoint: EndpointKey
    fileName: string
    query?: EndpointProps['query']
    endpointVariables?: Record<string, string>
}

/**
 * Fetches a CSV export as blob (keeps the API's UTF-8 BOM for Excel) and downloads it.
 */
export const useCsvExport = ({ endpoint, fileName, query, endpointVariables }: CsvExportOptions) => {
    const { formatMessage: fm } = useIntl()

    const mutation = useMutation({
        mutationKey: ['csvExport', endpoint, endpointVariables, query],
        mutationFn: async () => {
            const fetchCsv = queryMutate<Blob, void>(endpoint, 'get', {
                responseType: 'blob',
                query,
                endpointVariables,
            })
            const response = await fetchCsv(undefined)
            if (await isHtmlBlob(response.data)) throw new Error('Expected CSV, received HTML')
            downloadBlob(response.data, fileName)
        },
    })

    const exportCsv = () => {
        toast.promise(mutation.mutateAsync(), {
            loading: fm({ id: message.csvExport.loading }),
            success: fm({ id: message.csvExport.success }),
            error: fm({ id: message.csvExport.error }),
        })
    }

    return { exportCsv, isExporting: mutation.isPending }
}

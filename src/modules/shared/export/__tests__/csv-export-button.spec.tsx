import { fireEvent, screen, waitFor } from '@testing-library/react'

import { renderWithProviders } from '@/testutils/wrappers/renderWithProviders'
import { queryMutate } from '@/utils/fetcher'

import { CsvExportButton } from '../csv-export-button.cont'

jest.mock('@/utils/fetcher', () => ({
    queryMutate: jest.fn(),
}))

jest.mock('sonner', () => ({ toast: { promise: jest.fn((promise: Promise<unknown>) => promise.catch(() => {})) } }))
const sonner = jest.requireMock('sonner')

const mockQueryMutate = queryMutate as jest.Mock

let anchorClick: jest.SpyInstance
let downloadedName: string | undefined

beforeEach(() => {
    jest.clearAllMocks()
    downloadedName = undefined
    ;(global.URL as any).createObjectURL = jest.fn(() => 'blob:fake')
    ;(global.URL as any).revokeObjectURL = jest.fn()
    anchorClick = jest
        .spyOn(HTMLAnchorElement.prototype, 'click')
        .mockImplementation(function (this: HTMLAnchorElement) {
            downloadedName = this.download
        })
})

afterEach(() => anchorClick.mockRestore())

const mockExportResponse = (data: Blob = new Blob(['Name\r\n'])) => {
    const fetchFn = jest.fn().mockResolvedValue({ data })
    mockQueryMutate.mockReturnValue(fetchFn)
    return fetchFn
}

describe('CsvExportButton', () => {
    it('downloads the CSV fetched as blob from the given endpoint', async () => {
        const blob = new Blob(['﻿Name\r\n'])
        mockExportResponse(blob)

        renderWithProviders(
            <CsvExportButton
                endpoint="codebookExport"
                endpointVariables={{ codebook: 'USER_EXPERIMENT' }}
                fileName="user-experiments.csv"
            />,
        )
        fireEvent.click(screen.getByTestId('csv-export-button'))

        await waitFor(() => expect(downloadedName).toBe('user-experiments.csv'))
        expect(mockQueryMutate).toHaveBeenCalledWith(
            'codebookExport',
            'get',
            expect.objectContaining({
                responseType: 'blob',
                endpointVariables: { codebook: 'USER_EXPERIMENT' },
            }),
        )
        expect(URL.createObjectURL).toHaveBeenCalledWith(blob)
    })

    it('passes the table query (e.g. search) to the export endpoint', async () => {
        mockExportResponse()

        renderWithProviders(
            <CsvExportButton
                endpoint="researchersExport"
                query={{ search: 'novak' }}
                fileName="researchers.csv"
            />,
        )
        fireEvent.click(screen.getByTestId('csv-export-button'))

        await waitFor(() => expect(downloadedName).toBe('researchers.csv'))
        expect(mockQueryMutate).toHaveBeenCalledWith(
            'researchersExport',
            'get',
            expect.objectContaining({ query: { search: 'novak' } }),
        )
    })

    it('does not download and reports failure when the request fails', async () => {
        mockQueryMutate.mockReturnValue(jest.fn().mockRejectedValue(new Error('500')))

        renderWithProviders(<CsvExportButton endpoint="grantsExport" fileName="grants.csv" />)
        fireEvent.click(screen.getByTestId('csv-export-button'))

        await expect(sonner.toast.promise.mock.calls[0][0]).rejects.toThrow('500')
        expect(downloadedName).toBeUndefined()
    })

    it('rejects an HTML response (e.g. login page) instead of saving it as CSV', async () => {
        mockExportResponse(new Blob(['<html></html>'], { type: 'text/html' }))

        renderWithProviders(<CsvExportButton endpoint="grantsExport" fileName="grants.csv" />)
        fireEvent.click(screen.getByTestId('csv-export-button'))

        await expect(sonner.toast.promise.mock.calls[0][0]).rejects.toThrow()
        expect(downloadedName).toBeUndefined()
    })

    it('rejects an HTML body served without an html content type', async () => {
        mockExportResponse(new Blob(['  <!doctype html><html></html>']))

        renderWithProviders(<CsvExportButton endpoint="grantsExport" fileName="grants.csv" />)
        fireEvent.click(screen.getByTestId('csv-export-button'))

        await expect(sonner.toast.promise.mock.calls[0][0]).rejects.toThrow()
        expect(downloadedName).toBeUndefined()
    })
})

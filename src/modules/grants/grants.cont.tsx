import { type FC, useCallback, useRef } from 'react'

import { TableLayoutContainer } from '@/components/layout/TableLayoutContainer'
import useQueryManager from '@/hooks/useQueryManager'
import { CsvExportButton } from '@/modules/shared/export/csv-export-button.cont'
import { ROLE } from '@/types/constants/roles'

import { ColumnVisibilityDropdown } from '../shared/table/ColumnVisibilityDropdown.comp'
import { PaginationV2 as Pagination } from '../shared/table/PaginationV2'
import { usePandaTable } from '../shared/table/pandaTable/hooks/usePandaTable'
import type { PandaTableSettings } from '../shared/table/pandaTable/PandaTable'
import { PandaTableV2, type PandaTableV2Handle } from '../shared/table/pandaTableV2/PandaTableV2'
import { SearchBar, SearchBarButtonsComponent } from '../shared/table/SearchBar'
import { useGrantColumns } from './grants.columns'
import { useGrants } from './hooks/useGrants'
import { useOpenGrantForm } from './hooks/useOpenGrantForm'
import type { Grant } from './types/grant.types'

export const GrantsContainer: FC = () => {
    const tableId = 'grants'
    const tableRef = useRef<PandaTableV2Handle>(null)

    const columns = useGrantColumns()
    const { data, refetch, isLoading } = useGrants(tableId)
    const { query } = useQueryManager(tableId, undefined, true)

    const { openGrantForm } = useOpenGrantForm({ onSuccess: refetch })

    const tableSettings: PandaTableSettings<Grant> = {
        enableSorting: true,
        manualSorting: false,
        enableColumnReordering: true,
        enableQueryURL: true,
        enableColumnHiding: false,
    }

    const table = usePandaTable<Grant>({
        tableId,
        columns,
        data: data?.data || [],
        settings: tableSettings,
    })

    // Scroll table to top when page changes
    const handlePageChange = useCallback(() => {
        tableRef.current?.scrollToTop()
    }, [])

    return (
        <TableLayoutContainer>
            <SearchBar
                tableId={tableId}
                left={
                    <SearchBarButtonsComponent
                        editRole={ROLE.PUBLICATIONS_EDIT}
                        handleAdd={openGrantForm}
                        handleRefresh={refetch}
                    >
                        <CsvExportButton
                            endpoint="grantsExport"
                            query={{ search: query.search ?? null }}
                            fileName="grants.csv"
                        />
                    </SearchBarButtonsComponent>
                }
                right={<ColumnVisibilityDropdown table={table} />}
            />
            <PandaTableV2
                ref={tableRef}
                tableId={tableId}
                table={table}
                data={data?.data}
                settings={tableSettings}
                loading={isLoading}
            />
            <Pagination
                tableId={tableId}
                settings={{
                    enableQueryURL: true,
                    total: data?.totalCount,
                }}
                onPageChange={handlePageChange}
            />
        </TableLayoutContainer>
    )
}

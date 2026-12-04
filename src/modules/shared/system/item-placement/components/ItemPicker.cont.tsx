import type { FC } from 'react'
import { useCallback, useState } from 'react'

import { useDebounce } from '@/hooks/useDebounce'

import type { PhysicalItemRow, PhysicalItemsQuery } from '../api/placement.types'
import { usePhysicalItems } from '../hooks/usePhysicalItems'
import type { ItemPickerTab } from './ItemPicker.comp'
import { ItemPickerView } from './ItemPicker.comp'

const PAGE_SIZE = 20
const SEARCH_DEBOUNCE_MS = 300

const tabParams = (tab: ItemPickerTab, systemUid: string): Partial<PhysicalItemsQuery> => {
    if (tab === 'SPARES') return { spareFor: systemUid }
    if (tab === 'STOCK') return { container: 'STOCK' }
    return {}
}

/** Spares tab first when the system has spares, otherwise Stock (until the user picks a tab). */
export const resolveItemPickerTab = (
    chosen: ItemPickerTab | null,
    sparesCount: number | null,
): ItemPickerTab => chosen ?? (sparesCount === 0 ? 'STOCK' : 'SPARES')

interface ItemPickerProps {
    /** the system receiving the item: its spares tab, and its own item is not selectable */
    systemUid: string
    value: PhysicalItemRow | null
    onChange: (item: PhysicalItemRow | null) => void
    label?: string
}

/** Item-centric picker (Replace / Add): tabs Spares / Stock / All, server search. */
export const ItemPicker: FC<ItemPickerProps> = ({ systemUid, value, onChange, label }) => {
    const [chosenTab, setChosenTab] = useState<ItemPickerTab | null>(null)
    const [search, setSearch] = useState('')
    const [includeUndelivered, setIncludeUndelivered] = useState(false)
    const [page, setPage] = useState(1)
    const debouncedSearch: string = useDebounce(search, SEARCH_DEBOUNCE_MS)

    const sparesQuery = usePhysicalItems(
        { spareFor: systemUid, includeUndelivered, page: 1, pageSize: 1 },
        !value,
    )
    const sparesCount = sparesQuery.data?.totalCount ?? (sparesQuery.isError ? 0 : null)
    const tab = resolveItemPickerTab(chosenTab, sparesCount)

    const listQuery = usePhysicalItems(
        {
            ...tabParams(tab, systemUid),
            search: debouncedSearch,
            includeUndelivered,
            page,
            pageSize: PAGE_SIZE,
        },
        !value,
    )

    const handleTabChange = useCallback((next: ItemPickerTab) => {
        setChosenTab(next)
        setPage(1)
    }, [])
    const handleSearchChange = useCallback((next: string) => {
        setSearch(next)
        setPage(1)
    }, [])
    const handleUndeliveredChange = useCallback((next: boolean) => {
        setIncludeUndelivered(next)
        setPage(1)
    }, [])
    const isRowDisabled = useCallback(
        (row: PhysicalItemRow) => row.holder?.uid === systemUid,
        [systemUid],
    )

    const total = listQuery.data?.totalCount ?? 0

    return (
        <ItemPickerView
            label={label}
            value={value}
            onClear={() => onChange(null)}
            tab={tab}
            onTabChange={handleTabChange}
            sparesCount={sparesCount}
            search={search}
            onSearchChange={handleSearchChange}
            includeUndelivered={includeUndelivered}
            onIncludeUndeliveredChange={handleUndeliveredChange}
            rows={listQuery.data?.data ?? []}
            isLoading={listQuery.isFetching}
            isRowDisabled={isRowDisabled}
            onSelect={onChange}
            page={page}
            pageCount={Math.max(1, Math.ceil(total / PAGE_SIZE))}
            onPageChange={setPage}
        />
    )
}

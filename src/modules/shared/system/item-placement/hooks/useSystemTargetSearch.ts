import type { QueryFunction } from '@tanstack/react-query'
import { keepPreviousData, useQuery } from '@tanstack/react-query'

import type { AxiosError } from '@/types/http'
import type { SystemDetail as SystemsListRow, SystemsResponse } from '@/types/responses/systems'
import type { QueryFetcherKey } from '@/utils/fetcher'
import { queryFetcher } from '@/utils/fetcher'

import type { PickedSystem } from '../types'

export const SYSTEM_TARGET_SEARCH_QUERY_KEY = 'placementSystemSearch'
export const SYSTEM_TARGET_MIN_SEARCH = 2
const PAGE_SIZE = 30

const toPickedSystem = (row: SystemsListRow): PickedSystem => ({
    uid: row.uid,
    name: row.name,
    systemCode: row.systemCode ?? null,
    systemLevel: row.systemLevel ?? null,
    parentPath: (row.parentPath ?? []).map(({ uid, name }) => ({ uid, name })),
    location: row.location ? { uid: row.location.uid, name: row.location.name } : null,
    item: row.physicalItem?.uid
        ? {
              uid: row.physicalItem.uid,
              eun: row.physicalItem.eun ?? null,
              itemUsage: row.physicalItem.itemUsage ?? null,
              conditionStatus: row.physicalItem.conditionStatus ?? null,
          }
        : null,
})

/** `/systems` may nest matches under `subSystems` — flatten, first occurrence wins. */
export const flattenSystemRows = (rows: ReadonlyArray<SystemsListRow>): PickedSystem[] => {
    const seen = new Set<string>()
    const result: PickedSystem[] = []
    const visit = (row: SystemsListRow) => {
        if (!seen.has(row.uid)) {
            seen.add(row.uid)
            result.push(toPickedSystem(row))
        }
        row.subSystems?.forEach(visit)
    }
    rows.forEach(visit)
    return result
}

const searchQueryFn: QueryFunction<SystemsResponse, QueryFetcherKey> = ctx =>
    queryFetcher<SystemsResponse>('systemsList')(ctx)

/** Server search over the facility's systems (name / code), for SystemTargetPicker. */
export const useSystemTargetSearch = (search: string) => {
    const term = search.trim()
    const query = useQuery<SystemsResponse, AxiosError, PickedSystem[], QueryFetcherKey>({
        queryKey: [
            SYSTEM_TARGET_SEARCH_QUERY_KEY,
            {
                query: {
                    search: term,
                    pagination: JSON.stringify({ page: 1, pageSize: PAGE_SIZE }),
                    columnFilter: '[]',
                    sorting: '',
                },
            },
        ],
        queryFn: searchQueryFn,
        select: data => flattenSystemRows(data?.data ?? []),
        enabled: term.length >= SYSTEM_TARGET_MIN_SEARCH,
        placeholderData: keepPreviousData,
        staleTime: 30 * 1000,
    })
    return {
        systems: term.length >= SYSTEM_TARGET_MIN_SEARCH ? (query.data ?? []) : [],
        isLoading: query.isFetching,
        isSearchActive: term.length >= SYSTEM_TARGET_MIN_SEARCH,
    }
}

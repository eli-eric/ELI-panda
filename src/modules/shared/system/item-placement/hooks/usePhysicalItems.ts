import { keepPreviousData, useQuery } from '@tanstack/react-query'

import type { AxiosError } from '@/types/http'
import type { QueryFetcherKey } from '@/utils/fetcher'

import type { PhysicalItemsPage, PhysicalItemsQuery } from '../api/placement.types'
import {
    PHYSICAL_ITEMS_QUERY_KEY,
    physicalItemsQueryFn,
    toPhysicalItemsQuery,
} from '../api/placementApi'

/** GET /physical-items — item-centric search for the item picker (facility scoped). */
export const usePhysicalItems = (query: PhysicalItemsQuery, enabled = true) =>
    useQuery<PhysicalItemsPage, AxiosError, PhysicalItemsPage, QueryFetcherKey>({
        queryKey: [PHYSICAL_ITEMS_QUERY_KEY, { query: toPhysicalItemsQuery(query) }],
        queryFn: physicalItemsQueryFn,
        enabled,
        placeholderData: keepPreviousData,
        staleTime: 30 * 1000,
        retry: 1,
    })

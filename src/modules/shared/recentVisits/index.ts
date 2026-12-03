export {
    useRecordCatalogueItemVisit,
    useRecordOrderVisit,
    useRecordSystemVisit,
} from './hooks/recordVisitByType'
export { useRecentVisits } from './hooks/useRecentVisits'
export { useRecordVisit } from './hooks/useRecordVisit'
export { useRecentVisitsStore } from './store/useRecentVisitsStore'
export * from './types'
export { getOrderDetailPath, getRecentVisitPath } from './utils/recentVisitLinks'

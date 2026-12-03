import type { FC } from 'react'

import { useRecentVisits } from '@/modules/shared/recentVisits'

import { RecentlyVisited } from './RecentlyVisited.comp'

export const RecentlyVisitedContainer: FC = () => {
    const { visits, clear } = useRecentVisits()

    return <RecentlyVisited visits={visits} onClear={clear} />
}

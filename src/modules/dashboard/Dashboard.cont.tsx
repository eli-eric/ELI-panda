import type { FC } from 'react'
import { useIntl } from 'react-intl'

import { Card, CardContent } from '@/components/ui/card'
import { useAccessControl } from '@/hooks/useAccessControl'
import { message } from '@/i18n/src/messages'
import { CatalogueStatisticsContainer } from '@/modules/catalogueItem/components/statistics/CatalogueStatistics.cont'
import FileManager from '@/modules/shared/fileManager/FileManager'
import { FILE_TYPE } from '@/modules/shared/fileManager/types'
import { ROLE } from '@/types/constants/roles'

import { DashboardFooter } from './components/DashboardFooter.comp'
import { QuickNavigationContainer } from './components/QuickNavigation.cont'
import { RecentlyVisitedContainer } from './components/RecentlyVisited.cont'

/** Dashboard body: recent visits → quick navigation → general files → statistics → footer. */
export const DashboardContainer: FC = () => {
    const { formatMessage: fm } = useIntl()
    const hasFilesEditRole = useAccessControl(ROLE.DASHBOARD_FILES_ADMIN)()

    return (
        <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
            <RecentlyVisitedContainer />
            <QuickNavigationContainer />
            <Card>
                <CardContent>
                    <FileManager
                        itemType={FILE_TYPE.GENERAL}
                        uid="dashboard-files"
                        hasEditRole={hasFilesEditRole}
                        customTitle={fm({ id: message.dashboardPage.generalFiles })}
                    />
                </CardContent>
            </Card>
            <CatalogueStatisticsContainer />
            <DashboardFooter />
        </div>
    )
}

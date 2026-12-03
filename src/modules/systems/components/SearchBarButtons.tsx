import { SearchBarButtonsComponent } from '@/modules/shared/table/SearchBar'
import { ROLE } from '@/types/constants/roles'

import { useCreateSystemFromOverview } from '../hooks/useCreateSystemFromOverview'
import { ExportCsvButton } from './ExportCsvButton'
import { SystemFilterButtonContainer } from './filters/SystemsFilterButton.cont'

interface Props {
    onRefresh: () => void
    isRefreshing?: boolean
}

export const SearchBarButtons = ({ onRefresh, isRefreshing }: Props) => {
    const openCreateSystem = useCreateSystemFromOverview()

    const handleOpenDialog = () => {
        void openCreateSystem()
    }

    return (
        <SearchBarButtonsComponent
            handleAdd={handleOpenDialog}
            handleRefresh={onRefresh}
            isRefreshing={isRefreshing}
            editRole={ROLE.SYSTEM_EDIT}
        >
            <SystemFilterButtonContainer />
            <ExportCsvButton />
        </SearchBarButtonsComponent>
    )
}

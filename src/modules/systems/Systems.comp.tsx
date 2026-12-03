import type { FC } from 'react'

import type { HelpTopic } from '@/components/help/helpTopics'
import { TableLayoutContainer } from '@/components/layout/TableLayoutContainer'
import { cn } from '@/lib/utils'
import { isUnderCovered } from '@/modules/shared/system/coverage'

import { SystemsTable } from './components/table/Systems.table'
import { SYSTEMS_TABLE_ID } from './types/constants'

interface Props {
    enableQueryURL?: boolean
    enableDragAndDrop?: boolean
    tableId?: string
    dropsettings?: any
    className?: string
    hideButtons?: boolean
    SecondRowElement?: () => JSX.Element
    LeftSearchBarElement?: () => JSX.Element
    isGlobalSearch?: boolean
    helpTopic?: HelpTopic
}

export const SystemsComponent: FC<Props> = ({
    enableQueryURL = true,
    enableDragAndDrop,
    tableId = SYSTEMS_TABLE_ID,
    dropsettings,
    className,
    hideButtons = false,
    LeftSearchBarElement,
    SecondRowElement,
    isGlobalSearch,
    helpTopic,
}: Props) => {
    return (
        <TableLayoutContainer className={className}>
            <SystemsTable
                hideButtons={hideButtons}
                enableDragAndDrop={enableDragAndDrop}
                tableId={tableId}
                isGlobalSearch={isGlobalSearch}
                helpTopic={helpTopic}
                SecondRowElement={SecondRowElement}
                LeftSearchBarElement={LeftSearchBarElement}
                pageSizeDefault={50}
                className={'relative overflow-scroll scrollbar-style'}
                getRowProps={({ original }) => ({
                    className: cn(
                        original?.physicalItem && 'font-bold',
                        isUnderCovered(original?.statistics) &&
                            'text-red-500 dark:text-red-500 font-bold',
                    ),
                    dropsettings,
                })}
                settings={{
                    enableSorting: true,
                    enableColumnHiding: false,
                    enableFiltering: true,
                    manualFiltering: true,
                    enableQueryURL: enableQueryURL,
                    enableColumnReordering: false,
                }}
            />
        </TableLayoutContainer>
    )
}

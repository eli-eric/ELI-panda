import { Loader2, Package, Search, X } from 'lucide-react'
import type { FC } from 'react'
import { useIntl } from 'react-intl'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { message } from '@/i18n/src/messages'
import { cn } from '@/lib/utils'

import type { PickedSystem } from '../types'
import { isOccupied } from '../utils/placementPredicates'

const labels = message.itemPlacement.picker

const formatPath = (system: Pick<PickedSystem, 'parentPath'>) =>
    system.parentPath.map(ancestor => ancestor.name).join(' / ')

interface SystemSummaryProps {
    system: PickedSystem
}

const SystemSummary: FC<SystemSummaryProps> = ({ system }) => {
    const { formatMessage: fm } = useIntl()
    return (
        <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-sm font-medium">{system.name}</span>
                {system.systemCode && (
                    <code className="rounded bg-muted px-1 py-0.5 text-[10px] text-muted-foreground">
                        {system.systemCode}
                    </code>
                )}
                {isOccupied(system) && (
                    <Badge
                        variant="outline"
                        className="h-5 gap-1 rounded px-1.5 text-[10px] border-amber-300 bg-amber-500/10 text-amber-700 dark:border-amber-800 dark:text-amber-400"
                        data-testid={`occupied-${system.uid}`}
                    >
                        <Package />
                        {fm({ id: labels.occupied }, { eun: system.item?.eun ?? '' })}
                    </Badge>
                )}
            </div>
            {system.parentPath.length > 0 && (
                <p className="truncate text-xs text-muted-foreground">{formatPath(system)}</p>
            )}
        </div>
    )
}

interface SystemTargetPickerViewProps {
    label?: string
    value: PickedSystem | null
    onClear: () => void
    search: string
    onSearchChange: (search: string) => void
    isSearchActive: boolean
    isLoading: boolean
    systems: PickedSystem[]
    onSelect: (system: PickedSystem) => void
    minSearch: number
    testId: string
}

export const SystemTargetPickerView: FC<SystemTargetPickerViewProps> = ({
    label,
    value,
    onClear,
    search,
    onSearchChange,
    isSearchActive,
    isLoading,
    systems,
    onSelect,
    minSearch,
    testId,
}) => {
    const { formatMessage: fm } = useIntl()

    if (value) {
        return (
            <div className="space-y-1" data-testid={testId}>
                {label && <p className="text-sm font-medium">{label}</p>}
                <div
                    className="flex items-center gap-2 rounded-md border bg-muted/30 px-3 py-2"
                    data-testid={`${testId}-selected`}
                >
                    <SystemSummary system={value} />
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 gap-1 px-2 text-xs"
                        onClick={onClear}
                        aria-label={fm({ id: labels.change })}
                    >
                        <X className="size-3.5" />
                        {fm({ id: labels.change })}
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-1" data-testid={testId}>
            {label && <p className="text-sm font-medium">{label}</p>}
            <div className="relative">
                <Search className="absolute left-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    value={search}
                    onChange={event => onSearchChange(event.target.value)}
                    placeholder={fm({ id: labels.searchPlaceholder })}
                    className="pl-8"
                    data-testid={`${testId}-search`}
                    autoComplete="off"
                />
                {isLoading && (
                    <Loader2 className="absolute right-2 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                )}
            </div>
            <div className="max-h-60 overflow-y-auto rounded-md border scrollbar-style">
                {!isSearchActive ? (
                    <p className="p-3 text-xs text-muted-foreground">
                        {fm({ id: labels.typeToSearch }, { min: minSearch })}
                    </p>
                ) : systems.length === 0 && !isLoading ? (
                    <p className="p-3 text-xs text-muted-foreground">
                        {fm({ id: labels.noResults })}
                    </p>
                ) : (
                    <ul role="listbox">
                        {systems.map(system => (
                            <li key={system.uid} role="option" aria-selected={false}>
                                <button
                                    type="button"
                                    className={cn(
                                        'flex w-full items-center gap-2 border-b px-3 py-2 text-left last:border-b-0',
                                        'hover:bg-accent/50 focus-visible:bg-accent/50 focus-visible:outline-none',
                                    )}
                                    onClick={() => onSelect(system)}
                                    data-testid={`${testId}-option-${system.uid}`}
                                >
                                    <SystemSummary system={system} />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    )
}

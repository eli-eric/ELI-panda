import { Loader2, Search, Truck, X } from 'lucide-react'
import type { FC } from 'react'
import { useIntl } from 'react-intl'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { message } from '@/i18n/src/messages'
import { cn } from '@/lib/utils'

import type { PhysicalItemRow } from '../api/placement.types'
import { ContainerBadge } from './ContainerBadge.comp'

const labels = message.itemPlacement.itemPicker

export type ItemPickerTab = 'SPARES' | 'STOCK' | 'ALL'
export const ITEM_PICKER_TABS: ItemPickerTab[] = ['SPARES', 'STOCK', 'ALL']

const formatHolderPath = (row: PhysicalItemRow) =>
    row.holder?.parentPath.map(ancestor => ancestor.name).join(' / ') ?? ''

interface ItemSummaryProps {
    row: PhysicalItemRow
    showTrash: boolean
}

const ItemSummary: FC<ItemSummaryProps> = ({ row, showTrash }) => {
    const { formatMessage: fm } = useIntl()
    const catalogue = row.catalogueItem
    const catalogueLabel = [catalogue?.name, catalogue?.catalogueNumber].filter(Boolean).join(' · ')
    return (
        <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold">{row.eun ?? '—'}</span>
                {catalogueLabel && <span className="truncate text-sm">{catalogueLabel}</span>}
                {!row.isDelivered && (
                    <Badge
                        variant="outline"
                        className="h-5 gap-1 rounded px-1.5 text-[10px]"
                        data-testid={`undelivered-${row.uid}`}
                    >
                        <Truck />
                        {fm({ id: labels.undelivered })}
                    </Badge>
                )}
                {showTrash && row.inContainer === 'TRASH' && (
                    <ContainerBadge kind="TRASH" variant="location" />
                )}
            </div>
            <p className="truncate text-xs text-muted-foreground">
                {[row.serialNumber, row.itemUsage?.name, row.conditionStatus?.name]
                    .filter(Boolean)
                    .join(' · ')}
            </p>
            <p className="truncate text-xs text-muted-foreground" data-testid={`holder-${row.uid}`}>
                {fm({ id: labels.currentlyIn })}:{' '}
                {row.holder ? (
                    <>
                        <span className="font-medium text-foreground">{row.holder.name}</span>
                        {row.holder.systemCode && ` (${row.holder.systemCode})`}
                        {formatHolderPath(row) && ` — ${formatHolderPath(row)}`}
                    </>
                ) : (
                    fm({ id: labels.nowhere })
                )}
            </p>
        </div>
    )
}

interface ItemPickerViewProps {
    value: PhysicalItemRow | null
    onClear: () => void
    tab: ItemPickerTab
    onTabChange: (tab: ItemPickerTab) => void
    sparesCount: number | null
    search: string
    onSearchChange: (search: string) => void
    includeUndelivered: boolean
    onIncludeUndeliveredChange: (value: boolean) => void
    rows: PhysicalItemRow[]
    isLoading: boolean
    isRowDisabled: (row: PhysicalItemRow) => boolean
    onSelect: (row: PhysicalItemRow) => void
    page: number
    pageCount: number
    onPageChange: (page: number) => void
    label?: string
}

export const ItemPickerView: FC<ItemPickerViewProps> = props => {
    const { formatMessage: fm } = useIntl()
    const { value, onClear, label } = props

    if (value) {
        return (
            <div className="space-y-1" data-testid="item-picker">
                {label && <p className="text-sm font-medium">{label}</p>}
                <div
                    className="flex items-center gap-2 rounded-md border bg-muted/30 px-3 py-2"
                    data-testid="item-picker-selected"
                >
                    <ItemSummary row={value} showTrash />
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 gap-1 px-2 text-xs"
                        onClick={onClear}
                    >
                        <X className="size-3.5" />
                        {fm({ id: message.itemPlacement.picker.change })}
                    </Button>
                </div>
            </div>
        )
    }

    return <ItemPickerBrowser {...props} />
}

const ItemPickerBrowser: FC<ItemPickerViewProps> = ({
    tab,
    onTabChange,
    sparesCount,
    search,
    onSearchChange,
    includeUndelivered,
    onIncludeUndeliveredChange,
    rows,
    isLoading,
    isRowDisabled,
    onSelect,
    page,
    pageCount,
    onPageChange,
    label,
}) => {
    const { formatMessage: fm } = useIntl()

    return (
        <div className="space-y-2" data-testid="item-picker">
            {label && <p className="text-sm font-medium">{label}</p>}
            <div role="tablist" className="flex flex-wrap gap-1 rounded-md bg-muted p-1">
                {ITEM_PICKER_TABS.map(value => (
                    <button
                        key={value}
                        type="button"
                        role="tab"
                        aria-selected={tab === value}
                        onClick={() => onTabChange(value)}
                        className={cn(
                            'rounded px-3 py-1 text-xs font-medium transition-colors',
                            tab === value
                                ? 'bg-background text-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground',
                        )}
                        data-testid={`item-picker-tab-${value}`}
                    >
                        {fm({ id: labels.tabs[value] }, { count: sparesCount ?? '…' })}
                    </button>
                ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
                <div className="relative min-w-48 flex-1">
                    <Search className="absolute left-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={event => onSearchChange(event.target.value)}
                        placeholder={fm({ id: labels.searchPlaceholder })}
                        className="pl-8"
                        data-testid="item-picker-search"
                        autoComplete="off"
                    />
                    {isLoading && (
                        <Loader2 className="absolute right-2 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                    )}
                </div>
                <div className="flex items-center gap-2">
                    <Checkbox
                        id="item-picker-undelivered"
                        checked={includeUndelivered}
                        onCheckedChange={checked => onIncludeUndeliveredChange(checked === true)}
                        data-testid="item-picker-undelivered"
                    />
                    <Label
                        htmlFor="item-picker-undelivered"
                        className="cursor-pointer text-xs font-normal"
                    >
                        {fm({ id: labels.showUndelivered })}
                    </Label>
                </div>
            </div>
            <div className="max-h-72 overflow-y-auto rounded-md border scrollbar-style">
                {rows.length === 0 && !isLoading ? (
                    <p className="p-3 text-xs text-muted-foreground">
                        {fm({ id: labels.noResults })}
                    </p>
                ) : (
                    <ul role="listbox">
                        {rows.map(row => {
                            const disabled = isRowDisabled(row)
                            return (
                                <li
                                    key={row.uid}
                                    role="option"
                                    aria-selected={false}
                                    aria-disabled={disabled}
                                >
                                    <button
                                        type="button"
                                        disabled={disabled}
                                        className={cn(
                                            'flex w-full items-center gap-2 border-b px-3 py-2 text-left last:border-b-0',
                                            disabled
                                                ? 'cursor-not-allowed opacity-50'
                                                : 'hover:bg-accent/50 focus-visible:bg-accent/50 focus-visible:outline-none',
                                        )}
                                        onClick={() => onSelect(row)}
                                        title={disabled ? fm({ id: labels.thisSystem }) : undefined}
                                        data-testid={`item-picker-option-${row.uid}`}
                                    >
                                        <ItemSummary row={row} showTrash={tab === 'ALL'} />
                                    </button>
                                </li>
                            )
                        })}
                    </ul>
                )}
            </div>
            {pageCount > 1 && (
                <div className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
                    <span>{fm({ id: labels.page }, { page, pages: pageCount })}</span>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        disabled={page <= 1}
                        onClick={() => onPageChange(page - 1)}
                    >
                        {fm({ id: labels.previous })}
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        disabled={page >= pageCount}
                        onClick={() => onPageChange(page + 1)}
                    >
                        {fm({ id: labels.next })}
                    </Button>
                </div>
            )}
        </div>
    )
}

import { TriangleAlert } from 'lucide-react'
import type { FC } from 'react'
import { useIntl } from 'react-intl'

import { message } from '@/i18n/src/messages'
import { cn } from '@/lib/utils'

interface PropertyRowProps {
    name: string
    /** Effective (current) value — service value if overridden, otherwise catalogue value. */
    value: string | null
    unit?: string | null
    /** Original catalogue value, only set (possibly blank) when a service overrides the property. */
    original?: string | null
    variant: 'tab' | 'sidebar'
}

const withUnit = (value: string, unit?: string | null) => (unit ? `${value} (${unit})` : value)

const isBlank = (value?: string | null) => !value || value.trim() === ''

export const PropertyRow: FC<PropertyRowProps> = ({ name, value, unit, original, variant }) => {
    const { formatMessage: fm } = useIntl()

    const hasValue = !isBlank(value)
    const displayValue = hasValue ? withUnit(value as string, unit) : 'N/A'
    const isOverridden = original !== null && original !== undefined
    const wasText = isOverridden
        ? isBlank(original)
            ? fm({ id: message.systemHierarchy.physicalItem.properties.wasEmpty })
            : fm(
                  { id: message.systemHierarchy.physicalItem.properties.was },
                  { value: withUnit(original as string, unit) },
              )
        : null

    return (
        <div
            className={cn(
                'flex justify-between items-start text-sm py-0.5 gap-2',
                // service overrides stand out like on the legacy detail page
                isOverridden && 'rounded bg-destructive/5 -mx-1.5 px-1.5',
            )}
            data-testid={`property-row-${name}`}
            data-overridden={isOverridden}
        >
            <span className="text-muted-foreground text-xs shrink-0">{name}</span>
            <span
                className={cn(
                    'text-xs font-medium text-right break-words min-w-0',
                    variant === 'sidebar' && 'flex flex-col items-end',
                )}
            >
                <span
                    className={cn(
                        !hasValue && 'text-muted-foreground',
                        isOverridden && 'text-destructive font-semibold',
                    )}
                >
                    {displayValue}
                </span>
                {wasText && (
                    <span
                        className={cn(
                            'inline-flex items-center gap-0.5 text-muted-foreground font-normal',
                            variant === 'tab' && 'ml-1.5',
                        )}
                    >
                        <TriangleAlert className="size-3 shrink-0 text-destructive" />
                        <span className="line-through">{wasText}</span>
                    </span>
                )}
            </span>
        </div>
    )
}

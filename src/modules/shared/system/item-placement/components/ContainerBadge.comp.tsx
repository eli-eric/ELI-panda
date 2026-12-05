import { Archive, Trash2 } from 'lucide-react'
import type { FC } from 'react'
import { useIntl } from 'react-intl'

import { Badge } from '@/components/ui/badge'
import { message } from '@/i18n/src/messages'
import { cn } from '@/lib/utils'

import type { ContainerKind } from '../api/placement.types'

const KIND_CLASSES: Record<ContainerKind, string> = {
    STOCK: 'border-sky-300 bg-sky-500/10 text-sky-700 dark:border-sky-800 dark:text-sky-400',
    TRASH: 'border-rose-300 bg-rose-500/10 text-rose-700 dark:border-rose-800 dark:text-rose-400',
}

interface ContainerBadgeProps {
    kind: ContainerKind | null | undefined
    /** "in Trash" (item row) instead of plain "Trash" (container system) */
    variant?: 'container' | 'location'
    className?: string
}

/** Stock / Trash marker for container systems and for items sitting in them. */
export const ContainerBadge: FC<ContainerBadgeProps> = ({
    kind,
    variant = 'container',
    className,
}) => {
    const { formatMessage: fm } = useIntl()
    if (!kind) return null
    const Icon = kind === 'STOCK' ? Archive : Trash2
    const labels = message.itemPlacement.container
    const label =
        variant === 'location'
            ? fm({ id: kind === 'STOCK' ? labels.inStock : labels.inTrash })
            : fm({ id: labels[kind] })

    return (
        <Badge
            variant="outline"
            className={cn(
                'h-5 gap-1 rounded px-1.5 text-[10px] font-medium',
                KIND_CLASSES[kind],
                className,
            )}
            data-testid={`container-badge-${kind}`}
        >
            <Icon />
            {label}
        </Badge>
    )
}

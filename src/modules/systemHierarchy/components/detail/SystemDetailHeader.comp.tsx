import { ArrowLeft, Loader2 } from 'lucide-react'
import type { FC } from 'react'
import { useIntl } from 'react-intl'

import { Button } from '@/components/ui/button'
import { message } from '@/i18n/src/messages'
import { ContainerBadge } from '@/modules/shared/system/item-placement/components/ContainerBadge.comp'
import type { SelectAncestorHandler, SystemDetail } from '@/modules/shared/system/system-detail'
import { SystemBreadcrumbs } from '@/modules/shared/system/system-detail'

import { ActionsDropdown } from './ActionsDropdown.comp'

interface SystemDetailHeaderProps {
    system: SystemDetail
    onBack: () => void
    onSelectAncestor: SelectAncestorHandler
    isRefreshing?: boolean
}

export const SystemDetailHeader: FC<SystemDetailHeaderProps> = ({
    system,
    onBack,
    onSelectAncestor,
    isRefreshing = false,
}) => {
    const { formatMessage: fm } = useIntl()

    return (
        <div
            className="flex items-center gap-3 border-b border-border px-4 py-2"
            data-testid="system-hierarchy-detail-header"
        >
            <Button
                variant="outline"
                size="sm"
                onClick={onBack}
                className="h-8 gap-1.5 px-2 text-xs"
                data-testid="system-hierarchy-back-to-leaves"
            >
                <ArrowLeft className="size-3.5" />
                {fm({ id: message.systemHierarchy.detail.backToLeaves })}
            </Button>
            <div className="flex-1 min-w-0">
                <SystemBreadcrumbs
                    parentPath={system.parentPath ?? null}
                    currentName={system.name}
                    currentCode={system.systemCode}
                    onSelectAncestor={onSelectAncestor}
                />
            </div>
            <ContainerBadge kind={system.isContainer} />
            {isRefreshing && (
                <Loader2
                    className="size-4 shrink-0 animate-spin text-muted-foreground"
                    role="status"
                    aria-label={fm({ id: message.systemHierarchy.detail.updating })}
                    data-testid="system-hierarchy-detail-refreshing"
                />
            )}
            <ActionsDropdown system={system} onSystemDeleted={onBack} />
        </div>
    )
}

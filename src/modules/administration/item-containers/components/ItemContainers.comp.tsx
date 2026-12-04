import { Loader2 } from 'lucide-react'
import type { FC } from 'react'
import { useCallback, useMemo } from 'react'
import { useIntl } from 'react-intl'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { message } from '@/i18n/src/messages'
import type {
    ContainerKind,
    ContainerSystemRef,
    PickedSystem,
} from '@/modules/shared/system/item-placement'
import { ContainerBadge, SystemTargetPicker } from '@/modules/shared/system/item-placement'

import { canHoldContainerSubsystems } from '../utils/containerDraft'

const labels = message.itemContainersPage

interface ContainerCardProps {
    kind: ContainerKind
    value: ContainerSystemRef | null
    isPicking: boolean
    /** the other container: never offered for this one */
    otherUid: string | null
    onStartPicking: () => void
    onCancelPicking: () => void
    onPick: (system: PickedSystem) => void
    onClear: () => void
}

const ContainerCard: FC<ContainerCardProps> = ({
    kind,
    value,
    isPicking,
    otherUid,
    onStartPicking,
    onCancelPicking,
    onPick,
    onClear,
}) => {
    const { formatMessage: fm } = useIntl()
    const text = kind === 'STOCK' ? labels.stock : labels.trash
    const containerName = fm({ id: message.itemPlacement.container[kind] })
    // a container never holds an item directly
    const rules = useMemo(
        () => ({ allowOccupied: false, excludeUids: otherUid ? [otherUid] : [] }),
        [otherUid],
    )
    const isSelectable = useCallback(
        (system: PickedSystem) => canHoldContainerSubsystems(kind, system.systemLevel),
        [kind],
    )

    return (
        <Card data-testid={`item-container-${kind}`}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <ContainerBadge kind={kind} />
                    {fm({ id: text.title })}
                </CardTitle>
                <CardDescription>{fm({ id: text.description })}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
                {value ? (
                    <div
                        className="flex items-center gap-2 text-sm"
                        data-testid={`item-container-${kind}-value`}
                    >
                        <span className="font-medium">{value.name}</span>
                        {value.systemCode && (
                            <code className="rounded bg-muted px-1 py-0.5 text-xs text-muted-foreground">
                                {value.systemCode}
                            </code>
                        )}
                    </div>
                ) : (
                    <div className="text-sm" data-testid={`item-container-${kind}-empty`}>
                        <p className="font-medium">{fm({ id: labels.notSet })}</p>
                        <p className="text-xs text-muted-foreground">
                            {fm({ id: labels.notSetHint }, { container: containerName })}
                        </p>
                    </div>
                )}
                {isPicking ? (
                    <div className="space-y-2">
                        <SystemTargetPicker
                            label={fm({ id: labels.pickerTitle }, { container: containerName })}
                            value={null}
                            onChange={system => system && onPick(system)}
                            rules={rules}
                            isSelectable={isSelectable}
                            testId={`item-container-${kind}-picker`}
                        />
                        <Button type="button" variant="ghost" size="sm" onClick={onCancelPicking}>
                            {fm({ id: labels.cancel })}
                        </Button>
                    </div>
                ) : (
                    <div className="flex gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={onStartPicking}
                            data-testid={`item-container-${kind}-change`}
                        >
                            {fm({ id: value ? labels.change : labels.choose })}
                        </Button>
                        {value && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={onClear}
                                data-testid={`item-container-${kind}-clear`}
                            >
                                {fm({ id: labels.clear })}
                            </Button>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    )
}

interface ItemContainersViewProps {
    stock: ContainerSystemRef | null
    trash: ContainerSystemRef | null
    picking: ContainerKind | null
    onStartPicking: (kind: ContainerKind | null) => void
    onPick: (kind: ContainerKind, system: PickedSystem) => void
    onClear: (kind: ContainerKind) => void
    canSave: boolean
    isSaving: boolean
    validationError: string | null
    onSave: () => void
}

export const ItemContainersView: FC<ItemContainersViewProps> = ({
    stock,
    trash,
    picking,
    onStartPicking,
    onPick,
    onClear,
    canSave,
    isSaving,
    validationError,
    onSave,
}) => {
    const { formatMessage: fm } = useIntl()
    const cards: { kind: ContainerKind; value: ContainerSystemRef | null; other: string | null }[] =
        [
            { kind: 'STOCK', value: stock, other: trash?.uid ?? null },
            { kind: 'TRASH', value: trash, other: stock?.uid ?? null },
        ]

    return (
        <main
            className="mx-auto grid w-full max-w-5xl gap-6 p-4 sm:p-6"
            data-testid="item-containers-page"
        >
            <header className="grid gap-1">
                <h1 className="text-2xl font-semibold">{fm({ id: labels.title })}</h1>
                <p className="text-sm text-muted-foreground">{fm({ id: labels.subtitle })}</p>
            </header>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {cards.map(({ kind, value, other }) => (
                    <ContainerCard
                        key={kind}
                        kind={kind}
                        value={value}
                        otherUid={other}
                        isPicking={picking === kind}
                        onStartPicking={() => onStartPicking(kind)}
                        onCancelPicking={() => onStartPicking(null)}
                        onPick={system => onPick(kind, system)}
                        onClear={() => onClear(kind)}
                    />
                ))}
            </div>
            {validationError && <p className="text-sm text-destructive">{validationError}</p>}
            <div className="flex justify-end">
                <Button
                    type="button"
                    onClick={onSave}
                    disabled={!canSave || isSaving}
                    data-testid="item-containers-save"
                >
                    {isSaving && <Loader2 className="mr-2 size-4 animate-spin" />}
                    {fm({ id: labels.save })}
                </Button>
            </div>
        </main>
    )
}

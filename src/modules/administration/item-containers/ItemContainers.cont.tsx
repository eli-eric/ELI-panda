import { Loader2 } from 'lucide-react'
import type { FC } from 'react'
import { useState } from 'react'
import { useIntl } from 'react-intl'
import { toast } from 'sonner'

import { message } from '@/i18n/src/messages'
import type {
    ContainerKind,
    DefaultSystems,
    PickedSystem,
} from '@/modules/shared/system/item-placement'
import { useDefaultSystems, useSaveDefaultSystems } from '@/modules/shared/system/item-placement'
import { getErrorMessageText } from '@/types/http'

import { ItemContainersView } from './components/ItemContainers.comp'
import {
    CONTAINER_KEYS,
    EMPTY_CONTAINERS,
    isContainersDraftChanged,
    isSameSystemForBoth,
    toContainerRef,
    toDefaultSystemsUpdate,
} from './utils/containerDraft'

const labels = message.itemContainersPage

const readApiMessage = (error: unknown): string =>
    (
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? ''
    ).trim() || getErrorMessageText(error)

const ItemContainersEditor: FC<{ saved: DefaultSystems }> = ({ saved }) => {
    const { formatMessage: fm } = useIntl()
    const [draft, setDraft] = useState<DefaultSystems>(saved)
    const [picking, setPicking] = useState<ContainerKind | null>(null)
    const { mutateAsync, isPending } = useSaveDefaultSystems()

    const setContainer = (kind: ContainerKind, value: DefaultSystems['stock']) =>
        setDraft(current => ({ ...current, [CONTAINER_KEYS[kind]]: value }))

    const handlePick = (kind: ContainerKind, system: PickedSystem) => {
        setContainer(kind, toContainerRef(system))
        setPicking(null)
    }

    const isSame = isSameSystemForBoth(draft)

    const handleSave = () => {
        const promise = mutateAsync(toDefaultSystemsUpdate(draft))
        toast.promise(promise, {
            loading: fm({ id: labels.toast.saving }),
            success: fm({ id: labels.toast.saved }),
            // 400 (wrong facility / level / holds an item / stock == trash): the API's own text
            error: (error: unknown) => readApiMessage(error) || fm({ id: labels.toast.failed }),
        })
        // feedback lives in the toast
        promise.catch(() => undefined)
    }

    return (
        <ItemContainersView
            stock={draft.stock}
            trash={draft.trash}
            picking={picking}
            onStartPicking={setPicking}
            onPick={handlePick}
            onClear={kind => setContainer(kind, null)}
            canSave={isContainersDraftChanged(saved, draft) && !isSame}
            isSaving={isPending}
            validationError={isSame ? fm({ id: labels.sameSystem }) : null}
            onSave={handleSave}
        />
    )
}

/** Administration → Item containers: the facility's Stock and Trash systems. */
export const ItemContainersContainer: FC = () => {
    const { formatMessage: fm } = useIntl()
    const { data, isLoading, isError, dataUpdatedAt } = useDefaultSystems()

    if (isLoading) {
        return (
            <div
                className="flex items-center gap-2 p-6 text-sm text-muted-foreground"
                role="status"
            >
                <Loader2 className="size-4 animate-spin" />
                {fm({ id: message.itemPlacement.loading })}
            </div>
        )
    }
    if (isError) {
        return <p className="p-6 text-sm text-destructive">{fm({ id: labels.loadFailed })}</p>
    }
    // re-mount the editor on every fresh server state so the draft starts from it
    return <ItemContainersEditor key={dataUpdatedAt} saved={data ?? EMPTY_CONTAINERS} />
}

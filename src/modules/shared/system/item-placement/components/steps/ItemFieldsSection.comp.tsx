import type { FC } from 'react'
import { useIntl } from 'react-intl'

import Listbox from '@/components/form/Listbox'
import { message } from '@/i18n/src/messages'
import { CODEBOOK } from '@/types/constants/codebook'

const labels = message.itemPlacement.item

interface ItemFieldsSectionProps {
    /** form path of an ItemFieldValues object */
    name: 'item' | 'displacedItem'
    title: string
}

/** Usage + condition of an item being placed — pre-filled by destination, always editable. */
export const ItemFieldsSection: FC<ItemFieldsSectionProps> = ({ name, title }) => {
    const { formatMessage: fm } = useIntl()
    return (
        <fieldset className="space-y-2" data-testid={`placement-${name}-fields`}>
            <legend className="mb-2 text-sm font-medium">{title}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
                <Listbox
                    name={`${name}.itemUsage`}
                    customLabel={fm({ id: labels.itemUsage })}
                    codebook={CODEBOOK.ITEM_USAGE}
                />
                <Listbox
                    name={`${name}.conditionStatus`}
                    customLabel={fm({ id: labels.conditionStatus })}
                    codebook={CODEBOOK.ITEM_CONDITION_STATUS}
                />
            </div>
        </fieldset>
    )
}

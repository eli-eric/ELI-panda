import { ExternalLink } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { useIntl } from 'react-intl'

import { InlineFieldRow, InlineFieldValue } from '@/components/ui/inline-field'
import { message } from '@/i18n/src/messages'
import { PATH } from '@/types/constants/paths'

import type { SystemDetailCatalogueItem } from '../types'

const itemMessages = message.systemHierarchy.physicalItem
const itemForm = message.systemsPage.systemDetail.form.physicalItem

const CatalogueItemNameLink: FC<{ catalogueItem: SystemDetailCatalogueItem }> = ({
    catalogueItem,
}) => {
    const { formatMessage: fm } = useIntl()
    return (
        <Link
            href={PATH.CATALOGUE_ITEM + '/' + catalogueItem.uid}
            target="_blank"
            rel="noopener noreferrer"
            title={fm({ id: itemMessages.openInCatalogue })}
            className="flex min-h-9 items-center gap-1.5 rounded-md bg-muted px-3 py-1.5 text-sm text-primary hover:underline"
        >
            <span className="truncate">{catalogueItem.name}</span>
            <ExternalLink className="size-3.5 shrink-0" />
        </Link>
    )
}

interface CatalogueItemFieldsProps {
    catalogueItem: SystemDetailCatalogueItem | null
}

/** Read-only catalogue identity of a physical item: name (deep link), part number, supplier, description. */
export const CatalogueItemFields: FC<CatalogueItemFieldsProps> = ({ catalogueItem }) => {
    const { formatMessage: fm } = useIntl()

    return (
        <>
            <InlineFieldRow
                label={fm({ id: itemMessages.catalogueItem })}
                disabled={!catalogueItem}
            >
                {catalogueItem ? (
                    <CatalogueItemNameLink catalogueItem={catalogueItem} />
                ) : (
                    <InlineFieldValue value={null} disabled />
                )}
            </InlineFieldRow>
            <InlineFieldRow label={fm({ id: itemForm.partNumber.label })} disabled>
                <InlineFieldValue value={catalogueItem?.catalogueNumber ?? null} disabled />
            </InlineFieldRow>
            <InlineFieldRow label={fm({ id: itemMessages.supplier })} disabled>
                <InlineFieldValue value={catalogueItem?.supplier?.name ?? null} disabled />
            </InlineFieldRow>
            {catalogueItem?.description && (
                <InlineFieldRow label={fm({ id: itemMessages.catalogueDescription })} disabled>
                    <p className="whitespace-pre-wrap rounded-md bg-muted px-3 py-1.5 text-sm">
                        {catalogueItem.description}
                    </p>
                </InlineFieldRow>
            )}
        </>
    )
}

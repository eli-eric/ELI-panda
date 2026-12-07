import { BookOpen } from 'lucide-react'
import Image from 'next/image'
import type { FC } from 'react'
import { useIntl } from 'react-intl'

import { message } from '@/i18n/src/messages'
import { FILE_TYPE } from '@/modules/shared/fileManager/types'
import { useImages } from '@/modules/shared/imageManager/v2/hooks'

const itemMessages = message.systemHierarchy.physicalItem

interface CatalogueImageStripProps {
    catalogueItemUid?: string | null
}

/**
 * Read-only thumbnails of the catalogue item's images, shown next to the system's own
 * gallery. Managed in the Catalogue; each thumbnail opens the full image in a new tab.
 */
export const CatalogueImageStrip: FC<CatalogueImageStripProps> = ({ catalogueItemUid }) => {
    const { formatMessage: fm } = useIntl()
    const { data: images = [] } = useImages({
        itemType: FILE_TYPE.CATALOGUE,
        itemId: catalogueItemUid ?? undefined,
    })

    if (!catalogueItemUid || images.length === 0) return null

    return (
        <div className="rounded-md border bg-muted/30 px-2 py-1.5" data-testid="catalogue-images">
            <div
                className="mb-1 flex items-center gap-1 text-xs text-muted-foreground"
                title={fm({ id: itemMessages.catalogueImagesHint })}
            >
                <BookOpen className="size-3" />
                <span className="font-medium">{fm({ id: itemMessages.catalogueImages })}</span>
            </div>
            <div className="flex flex-wrap gap-1">
                {images.map(image => (
                    <a
                        key={image.id}
                        href={image.url}
                        target="_blank"
                        rel="noreferrer"
                        title={image.name}
                        className="relative size-10 overflow-hidden rounded-sm border border-muted-foreground/20 hover:border-primary"
                    >
                        <Image
                            src={image.url}
                            alt={image.name}
                            unoptimized
                            fill
                            className="object-cover"
                            sizes="40px"
                        />
                    </a>
                ))}
            </div>
        </div>
    )
}

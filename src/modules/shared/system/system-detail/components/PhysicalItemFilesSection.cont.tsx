import type { FC } from 'react'

import { usePermission } from '@/hooks/usePermission'
import FileManager from '@/modules/shared/fileManager/FileManager'
import { FILE_TYPE } from '@/modules/shared/fileManager/types'
import { ROLE } from '@/types/constants/roles'

interface PhysicalItemFilesSectionProps {
    physicalItemUid: string
    title?: string
}

/** Files + links attached to the physical item itself (not the system); same gating as system attachments. */
export const PhysicalItemFilesSection: FC<PhysicalItemFilesSectionProps> = ({
    physicalItemUid,
    title,
}) => {
    // files are role-gated only (responsibility is a soft lock for audited fields)
    const canEdit = !!usePermission([ROLE.SYSTEM_EDIT])

    return (
        <div data-testid={`physical-item-files-${physicalItemUid}`}>
            <FileManager
                itemType={FILE_TYPE.ITEM}
                uid={physicalItemUid}
                hasEditRole={canEdit}
                customTitle={title}
            />
        </div>
    )
}

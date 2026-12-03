import { useCallback } from 'react'

import { useCreateSystemDialog } from '@/modules/shared/system/system-create/hooks/useCreateSystemDialog'
import type { SystemDetail } from '@/modules/shared/system/system-detail'
import type { SystemLevel } from '@/types/constants/systemLevel'

import { useHierarchyNavigation } from './useHierarchyNavigation'

const toNavigationHint = (created: SystemDetail) => ({
    name: created.name,
    systemCode: created.systemCode,
    systemLevel: created.systemLevel,
    parentPath: created.parentPath,
})

/**
 * Explorer entry to the shared Create System dialog: a new folder is selected in the
 * tree (its leaves panel), a new end system becomes the open detail.
 */
export const useCreateSubsystemAction = () => {
    const { selectLeaf, selectParent } = useHierarchyNavigation()
    const handleCreated = useCallback(
        (created: SystemDetail) =>
            created.isTreeNode
                ? selectParent(created.uid, toNavigationHint(created))
                : selectLeaf(created.uid),
        [selectLeaf, selectParent],
    )
    const openCreateSystem = useCreateSystemDialog({ onCreated: handleCreated })

    const handleCreateSubsystem = useCallback(
        (parentUid: string, parentName: string, parentLevel: SystemLevel) =>
            openCreateSystem({ uid: parentUid, name: parentName, level: parentLevel }),
        [openCreateSystem],
    )

    return { handleCreateSubsystem }
}

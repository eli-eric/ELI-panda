import { useCallback } from 'react'

import { useCreateSystemDialog } from '@/modules/shared/system/system-create/hooks/useCreateSystemDialog'
import type { SystemDetail } from '@/modules/shared/system/system-detail'
import type { SystemLevel } from '@/types/constants/systemLevel'

import { useHierarchyStore } from '../store/useHierarchyStore'
import { useHierarchyNavigation } from './useHierarchyNavigation'

const toNavigationHint = (created: SystemDetail) => ({
    name: created.name,
    systemCode: created.systemCode,
    systemLevel: created.systemLevel,
    parentPath: created.parentPath,
})

interface UseCreateSubsystemActionOptions {
    /** replaces the default navigation (e.g. the graph stays put and expands instead) */
    onCreated?: (created: SystemDetail) => void
}

/**
 * Explorer entry to the shared Create System dialog: by default a new folder is selected
 * in the tree (its leaves panel), a new end system becomes the open detail.
 */
export const useCreateSubsystemAction = ({ onCreated }: UseCreateSubsystemActionOptions = {}) => {
    const { selectLeaf, selectParent } = useHierarchyNavigation()
    const expandNodes = useHierarchyStore(state => state.expandNodes)
    const handleCreated = useCallback(
        (created: SystemDetail) => {
            if (!created.isTreeNode) return selectLeaf(created.uid)
            // open the branch so the new selection is visible (as the deep-link resolver does)
            expandNodes(created.parentPath.map(ancestor => ancestor.uid))
            selectParent(created.uid, toNavigationHint(created))
        },
        [selectLeaf, selectParent, expandNodes],
    )
    const openCreateSystem = useCreateSystemDialog({ onCreated: onCreated ?? handleCreated })

    const handleCreateSubsystem = useCallback(
        (parentUid: string, parentName: string, parentLevel: SystemLevel) =>
            openCreateSystem({ uid: parentUid, name: parentName, level: parentLevel }),
        [openCreateSystem],
    )

    return { handleCreateSubsystem }
}

import { act, renderHook } from '@testing-library/react'

import { useCreateSystemDialog } from '@/modules/shared/system/system-create/hooks/useCreateSystemDialog'
import type { SystemDetail } from '@/modules/shared/system/system-detail'
import { makeSystemDetail } from '@/testutils/factories/systemDetail'
import { SystemLevel } from '@/types/constants/systemLevel'

import { useCreateSubsystemAction } from '../useCreateSubsystemAction'
import { useHierarchyNavigation } from '../useHierarchyNavigation'

jest.mock('@/modules/shared/system/system-create/hooks/useCreateSystemDialog', () => ({
    useCreateSystemDialog: jest.fn(),
}))
jest.mock('../useHierarchyNavigation', () => ({ useHierarchyNavigation: jest.fn() }))

const mockUseCreateSystemDialog = useCreateSystemDialog as jest.Mock
const mockUseHierarchyNavigation = useHierarchyNavigation as jest.Mock

let openCreateSystem: jest.Mock
let selectLeaf: jest.Mock
let selectParent: jest.Mock

const getOnCreated = () =>
    mockUseCreateSystemDialog.mock.calls.at(-1)[0].onCreated as (created: SystemDetail) => void

beforeEach(() => {
    jest.clearAllMocks()
    openCreateSystem = jest.fn()
    selectLeaf = jest.fn()
    selectParent = jest.fn()
    mockUseCreateSystemDialog.mockReturnValue(openCreateSystem)
    mockUseHierarchyNavigation.mockReturnValue({ selectLeaf, selectParent })
})

describe('useCreateSubsystemAction', () => {
    it('opens the create dialog with the given parent', () => {
        const { result } = renderHook(() => useCreateSubsystemAction())

        act(() => {
            void result.current.handleCreateSubsystem('p-1', 'Parent', SystemLevel.KeySystems)
        })

        expect(openCreateSystem).toHaveBeenCalledWith({
            uid: 'p-1',
            name: 'Parent',
            level: SystemLevel.KeySystems,
        })
    })

    it('opens a created leaf as the detail', () => {
        renderHook(() => useCreateSubsystemAction())

        getOnCreated()(makeSystemDetail({ uid: 'leaf-1', isTreeNode: false }))

        expect(selectLeaf).toHaveBeenCalledWith('leaf-1')
        expect(selectParent).not.toHaveBeenCalled()
    })

    it('selects a created folder in the tree', () => {
        renderHook(() => useCreateSubsystemAction())

        getOnCreated()(
            makeSystemDetail({
                uid: 'folder-1',
                name: 'Folder',
                isTreeNode: true,
                systemLevel: SystemLevel.KeySystems,
                parentPath: [{ uid: 'p-1', name: 'Parent' }],
            }),
        )

        expect(selectParent).toHaveBeenCalledWith(
            'folder-1',
            expect.objectContaining({ name: 'Folder', systemLevel: SystemLevel.KeySystems }),
        )
        expect(selectLeaf).not.toHaveBeenCalled()
    })
})

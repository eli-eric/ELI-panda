import { act, renderHook } from '@testing-library/react'

import { useCreateSystemDialog } from '@/modules/shared/system/system-create/hooks/useCreateSystemDialog'
import type { SystemDetail } from '@/modules/shared/system/system-detail'
import { makeSystemDetail } from '@/testutils/factories/systemDetail'
import { SystemLevel } from '@/types/constants/systemLevel'

import { useHierarchyStore } from '../../store/useHierarchyStore'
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
    useHierarchyStore.setState({ expandedNodes: [] })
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

    it('expands the ancestors of a created folder so it is visible', () => {
        renderHook(() => useCreateSubsystemAction())

        getOnCreated()(
            makeSystemDetail({
                uid: 'folder-1',
                isTreeNode: true,
                parentPath: [
                    { uid: 'root', name: 'Root' },
                    { uid: 'p-1', name: 'Parent' },
                ],
            }),
        )

        expect(useHierarchyStore.getState().expandedNodes).toEqual(
            expect.arrayContaining(['root', 'p-1']),
        )
    })

    it('hands the created system to a caller-provided onCreated instead of navigating', () => {
        const onCreated = jest.fn()
        renderHook(() => useCreateSubsystemAction({ onCreated }))
        const created = makeSystemDetail({ uid: 'new', isTreeNode: true })

        getOnCreated()(created)

        expect(onCreated).toHaveBeenCalledWith(created)
        expect(selectParent).not.toHaveBeenCalled()
        expect(selectLeaf).not.toHaveBeenCalled()
    })
})

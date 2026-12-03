import { renderHook } from '@testing-library/react'

import { SystemLevel } from '@/types/constants/systemLevel'

import { useSystemHierarchy } from '../queries/useSystemHierarchy'
import { useCreateSubsystemAction } from '../useCreateSubsystemAction'
import { useGraphHierarchyActions } from '../useGraphHierarchyActions'
import { useTreeNodeFlagAction } from '../useTreeNodeFlagAction'

jest.mock('../queries/useSystemHierarchy', () => ({ useSystemHierarchy: jest.fn() }))
jest.mock('../useCreateSubsystemAction', () => ({ useCreateSubsystemAction: jest.fn() }))
jest.mock('../useTreeNodeFlagAction', () => ({ useTreeNodeFlagAction: jest.fn() }))

const mockUseSystemHierarchy = useSystemHierarchy as jest.Mock
const mockUseCreateSubsystemAction = useCreateSubsystemAction as jest.Mock
const mockUseTreeNodeFlagAction = useTreeNodeFlagAction as jest.Mock

const treeNode = (uid: string, children: unknown[] = [], hasLeafChildren = false) => ({
    uid,
    name: uid,
    systemLevel: SystemLevel.KeySystems,
    hasLeafChildren,
    children,
})

let handleCreateSubsystem: jest.Mock
let handleConvertToFolder: jest.Mock
let handleConvertToLeaf: jest.Mock

beforeEach(() => {
    jest.clearAllMocks()
    handleCreateSubsystem = jest.fn()
    handleConvertToFolder = jest.fn()
    handleConvertToLeaf = jest.fn()
    mockUseCreateSubsystemAction.mockReturnValue({ handleCreateSubsystem })
    mockUseTreeNodeFlagAction.mockReturnValue({
        canEdit: true,
        handleConvertToFolder,
        handleConvertToLeaf,
    })
    mockUseSystemHierarchy.mockReturnValue({
        nodes: [treeNode('root', [treeNode('folder')])],
        isLoading: false,
    })
})

const graphNode = (uid: string, systemLevel: string = SystemLevel.KeySystems) => ({
    uid,
    name: `Name ${uid}`,
    systemLevel,
})

describe('useGraphHierarchyActions', () => {
    it('hands the create callback to the shared create action (no navigation)', () => {
        const onCreated = jest.fn()
        renderHook(() => useGraphHierarchyActions({ onCreated }))

        expect(mockUseCreateSubsystemAction).toHaveBeenCalledWith({ onCreated })
    })

    it('binds create subsystem to the node with its level', () => {
        const { result } = renderHook(() => useGraphHierarchyActions({ onCreated: jest.fn() }))
        const menu = result.current.getHierarchyMenu(graphNode('leaf'))

        expect(menu.canCreate).toBe(true)
        menu.onCreateSubsystem()
        expect(handleCreateSubsystem).toHaveBeenCalledWith(
            'leaf',
            'Name leaf',
            SystemLevel.KeySystems,
        )
    })

    it('disables create where the level allows no children', () => {
        const { result } = renderHook(() => useGraphHierarchyActions({ onCreated: jest.fn() }))
        expect(result.current.getHierarchyMenu(graphNode('t', SystemLevel.Trash)).canCreate).toBe(
            false,
        )
    })

    it('derives the folder flag from the hierarchy tree', () => {
        const { result } = renderHook(() => useGraphHierarchyActions({ onCreated: jest.fn() }))

        const leaf = result.current.getHierarchyMenu(graphNode('leaf'))
        expect(leaf).toEqual(
            expect.objectContaining({ canConvertToFolder: true, canConvertToLeaf: false }),
        )
        leaf.onConvertToFolder()
        expect(handleConvertToFolder).toHaveBeenCalledWith('leaf', 'Name leaf')

        const folder = result.current.getHierarchyMenu(graphNode('folder'))
        expect(folder).toEqual(
            expect.objectContaining({ canConvertToFolder: false, canConvertToLeaf: true }),
        )
        folder.onConvertToLeaf()
        expect(handleConvertToLeaf).toHaveBeenCalledWith('folder', 'Name folder')

        expect(result.current.getHierarchyMenu(graphNode('root'))).toEqual(
            expect.objectContaining({ canConvertToFolder: false, canConvertToLeaf: false }),
        )
    })

    it('marks the flag unknown while the hierarchy loads', () => {
        mockUseSystemHierarchy.mockReturnValue({ nodes: [], isLoading: true })
        const { result } = renderHook(() => useGraphHierarchyActions({ onCreated: jest.fn() }))

        expect(result.current.getHierarchyMenu(graphNode('leaf'))).toEqual(
            expect.objectContaining({
                isFlagKnown: false,
                canConvertToFolder: false,
                canConvertToLeaf: false,
            }),
        )
    })

    it('marks the flag unknown while a stale hierarchy refetches (e.g. right after a convert)', () => {
        mockUseSystemHierarchy.mockReturnValue({
            nodes: [treeNode('root', [treeNode('folder')])],
            isLoading: false,
            isFetching: true,
        })
        const { result } = renderHook(() => useGraphHierarchyActions({ onCreated: jest.fn() }))

        expect(result.current.getHierarchyMenu(graphNode('folder'))).toEqual(
            expect.objectContaining({
                isFlagKnown: false,
                canConvertToFolder: false,
                canConvertToLeaf: false,
            }),
        )
    })

    it('reports the edit role', () => {
        mockUseTreeNodeFlagAction.mockReturnValue({
            canEdit: false,
            handleConvertToFolder,
            handleConvertToLeaf,
        })
        const { result } = renderHook(() => useGraphHierarchyActions({ onCreated: jest.fn() }))
        expect(result.current.getHierarchyMenu(graphNode('leaf')).canEdit).toBe(false)
    })
})

import { renderHook } from '@testing-library/react'

import { usePermission } from '@/hooks/usePermission'
import { SystemLevel } from '@/types/constants/systemLevel'

import { useCreateSubsystemAction } from '../useCreateSubsystemAction'
import { useGraphHierarchyActions } from '../useGraphHierarchyActions'

jest.mock('@/hooks/usePermission', () => ({ usePermission: jest.fn() }))
jest.mock('../useCreateSubsystemAction', () => ({ useCreateSubsystemAction: jest.fn() }))

const mockUsePermission = usePermission as jest.Mock
const mockUseCreateSubsystemAction = useCreateSubsystemAction as jest.Mock

let handleCreateSubsystem: jest.Mock

beforeEach(() => {
    jest.clearAllMocks()
    handleCreateSubsystem = jest.fn()
    mockUseCreateSubsystemAction.mockReturnValue({ handleCreateSubsystem })
    mockUsePermission.mockReturnValue(true)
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

    it('offers only create subsystem, no folder / leaf conversion', () => {
        const { result } = renderHook(() => useGraphHierarchyActions({ onCreated: jest.fn() }))
        expect(Object.keys(result.current.getHierarchyMenu(graphNode('leaf'))).sort()).toEqual([
            'canCreate',
            'canEdit',
            'onCreateSubsystem',
        ])
    })

    it('reports the edit role', () => {
        mockUsePermission.mockReturnValue(false)
        const { result } = renderHook(() => useGraphHierarchyActions({ onCreated: jest.fn() }))
        expect(result.current.getHierarchyMenu(graphNode('leaf')).canEdit).toBe(false)
    })
})

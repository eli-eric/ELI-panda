import { act, renderHook } from '@testing-library/react'
import { toast } from 'sonner'

import { usePermission } from '@/hooks/usePermission'
import { confirmSystemEdit } from '@/modules/shared/system/edit-permission'
import { makeSystemDetail } from '@/testutils/factories/systemDetail'

import { useSetTreeNodeFlag } from '../mutations/useSetTreeNodeFlag'
import { useHierarchyNavigation } from '../useHierarchyNavigation'
import { useTreeNodeFlagAction } from '../useTreeNodeFlagAction'

jest.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({}) }))
jest.mock('@/hooks/usePermission', () => ({ usePermission: jest.fn() }))
jest.mock('@/modules/shared/system/edit-permission', () => ({ confirmSystemEdit: jest.fn() }))
jest.mock('../mutations/useSetTreeNodeFlag', () => ({ useSetTreeNodeFlag: jest.fn() }))
jest.mock('../useHierarchyNavigation', () => ({ useHierarchyNavigation: jest.fn() }))
jest.mock('sonner', () => ({ toast: { promise: jest.fn() } }))
jest.mock('react-intl', () => ({
    useIntl: () => ({
        formatMessage: ({ id }: { id: string }, values?: Record<string, unknown>) =>
            [id, values?.name].filter(v => v != null).join('|'),
    }),
}))

const mockUsePermission = usePermission as jest.Mock
const mockConfirm = confirmSystemEdit as jest.Mock
const mockUseSetTreeNodeFlag = useSetTreeNodeFlag as jest.Mock
const mockToastPromise = toast.promise as jest.Mock
const mockUseHierarchyNavigation = useHierarchyNavigation as jest.Mock

let mutateAsync: jest.Mock
let openLeafUnderParent: jest.Mock

const getToastHandlers = () =>
    mockToastPromise.mock.calls[0][1] as {
        loading: string
        success: (detail: unknown) => string
        error: (error: unknown) => string
    }

beforeEach(() => {
    jest.clearAllMocks()
    mutateAsync = jest.fn().mockResolvedValue({})
    openLeafUnderParent = jest.fn()
    mockUseHierarchyNavigation.mockReturnValue({ selectedParentUid: null, openLeafUnderParent })
    mockUsePermission.mockReturnValue(true)
    mockConfirm.mockResolvedValue(true)
    mockUseSetTreeNodeFlag.mockReturnValue({ setTreeNodeFlag: mutateAsync, isPending: false })
})

describe('useTreeNodeFlagAction', () => {
    it('converts a leaf to a folder after the soft lock passes', async () => {
        const { result } = renderHook(() => useTreeNodeFlagAction())

        await act(async () => result.current.handleConvertToFolder('sys-1', 'Pump'))

        expect(mockConfirm).toHaveBeenCalledWith(expect.anything(), 'sys-1', expect.any(Function))
        expect(mutateAsync).toHaveBeenCalledWith('sys-1', true)
        expect(getToastHandlers().success(makeSystemDetail())).toBe(
            'systemHierarchy.treeNode.convertedToFolder|Pump',
        )
    })

    it('converts a folder to a leaf', async () => {
        const { result } = renderHook(() => useTreeNodeFlagAction())

        await act(async () => result.current.handleConvertToLeaf('sys-1', 'Rack'))

        expect(mutateAsync).toHaveBeenCalledWith('sys-1', false)
        expect(getToastHandlers().success(makeSystemDetail())).toBe(
            'systemHierarchy.treeNode.convertedToLeaf|Rack',
        )
    })

    it('explains a 400 (folder still has subsystems)', async () => {
        const { result } = renderHook(() => useTreeNodeFlagAction())

        await act(async () => result.current.handleConvertToLeaf('sys-1', 'Rack'))

        expect(getToastHandlers().error({ response: { status: 400 } })).toBe(
            'systemHierarchy.treeNode.hasSubsystems|Rack',
        )
        expect(getToastHandlers().error({ response: { status: 500 } })).toBe(
            'systemHierarchy.treeNode.error|Rack',
        )
    })

    it('does nothing when the soft lock is declined', async () => {
        mockConfirm.mockResolvedValue(false)
        const { result } = renderHook(() => useTreeNodeFlagAction())

        await act(async () => result.current.handleConvertToFolder('sys-1', 'Pump'))

        expect(mutateAsync).not.toHaveBeenCalled()
    })

    it('does nothing without the edit role', async () => {
        mockUsePermission.mockReturnValue(false)
        const { result } = renderHook(() => useTreeNodeFlagAction())

        await act(async () => result.current.handleConvertToFolder('sys-1', 'Pump'))

        expect(result.current.canEdit).toBe(false)
        expect(mockConfirm).not.toHaveBeenCalled()
        expect(mutateAsync).not.toHaveBeenCalled()
    })

    it('moves the selection off a converted folder that is the selected tree node', async () => {
        mockUseHierarchyNavigation.mockReturnValue({
            selectedParentUid: 'sys-1',
            openLeafUnderParent,
        })
        const { result } = renderHook(() => useTreeNodeFlagAction())

        await act(async () => result.current.handleConvertToLeaf('sys-1', 'Rack'))
        getToastHandlers().success(
            makeSystemDetail({
                uid: 'sys-1',
                parentPath: [
                    { uid: 'root', name: 'Root' },
                    { uid: 'parent', name: 'Parent' },
                ],
            }),
        )

        expect(openLeafUnderParent).toHaveBeenCalledWith('parent', 'sys-1')
    })

    it('keeps the selection when converting another node', async () => {
        mockUseHierarchyNavigation.mockReturnValue({
            selectedParentUid: 'other',
            openLeafUnderParent,
        })
        const { result } = renderHook(() => useTreeNodeFlagAction())

        await act(async () => result.current.handleConvertToLeaf('sys-1', 'Rack'))
        getToastHandlers().success(
            makeSystemDetail({ uid: 'sys-1', parentPath: [{ uid: 'parent', name: 'Parent' }] }),
        )

        expect(openLeafUnderParent).not.toHaveBeenCalled()
    })
})

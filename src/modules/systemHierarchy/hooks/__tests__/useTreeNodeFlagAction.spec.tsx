import { act, renderHook } from '@testing-library/react'
import { toast } from 'sonner'

import { usePermission } from '@/hooks/usePermission'
import { confirmSystemEdit } from '@/modules/shared/system/edit-permission'

import { useSetTreeNodeFlag } from '../mutations/useSetTreeNodeFlag'
import { useTreeNodeFlagAction } from '../useTreeNodeFlagAction'

jest.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({}) }))
jest.mock('@/hooks/usePermission', () => ({ usePermission: jest.fn() }))
jest.mock('@/modules/shared/system/edit-permission', () => ({ confirmSystemEdit: jest.fn() }))
jest.mock('../mutations/useSetTreeNodeFlag', () => ({ useSetTreeNodeFlag: jest.fn() }))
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

let mutateAsync: jest.Mock

const getToastHandlers = () =>
    mockToastPromise.mock.calls[0][1] as {
        loading: string
        success: () => string
        error: (error: unknown) => string
    }

beforeEach(() => {
    jest.clearAllMocks()
    mutateAsync = jest.fn().mockResolvedValue({})
    mockUsePermission.mockReturnValue(true)
    mockConfirm.mockResolvedValue(true)
    mockUseSetTreeNodeFlag.mockReturnValue({ mutateAsync, isPending: false })
})

describe('useTreeNodeFlagAction', () => {
    it('converts a leaf to a folder after the soft lock passes', async () => {
        const { result } = renderHook(() => useTreeNodeFlagAction())

        await act(async () => result.current.handleConvertToFolder('sys-1', 'Pump'))

        expect(mockConfirm).toHaveBeenCalledWith(expect.anything(), 'sys-1', expect.any(Function))
        expect(mutateAsync).toHaveBeenCalledWith({ uid: 'sys-1', isTreeNode: true })
        expect(getToastHandlers().success()).toBe('systemHierarchy.treeNode.convertedToFolder|Pump')
    })

    it('converts a folder to a leaf', async () => {
        const { result } = renderHook(() => useTreeNodeFlagAction())

        await act(async () => result.current.handleConvertToLeaf('sys-1', 'Rack'))

        expect(mutateAsync).toHaveBeenCalledWith({ uid: 'sys-1', isTreeNode: false })
        expect(getToastHandlers().success()).toBe('systemHierarchy.treeNode.convertedToLeaf|Rack')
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
})

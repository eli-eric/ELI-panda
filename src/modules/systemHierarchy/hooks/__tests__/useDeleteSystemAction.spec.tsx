import { act, renderHook } from '@testing-library/react'
import { toast } from 'sonner'

import { usePermission } from '@/hooks/usePermission'
import useWarningModal from '@/hooks/useWarningModal'
import {
    getOutsideResponsibilityNote,
    markSystemEditConfirmed,
} from '@/modules/shared/system/edit-permission'
import { useSystemDetail } from '@/modules/shared/system/system-detail'

import { useDeleteSystem } from '../mutations/useDeleteSystem'
import { useSystemHierarchy } from '../queries/useSystemHierarchy'
import { useDeleteSystemAction } from '../useDeleteSystemAction'
import { useHierarchyNavigation } from '../useHierarchyNavigation'

jest.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({}) }))
jest.mock('@/hooks/usePermission', () => ({ usePermission: jest.fn() }))
jest.mock('@/hooks/useWarningModal', () => ({ __esModule: true, default: jest.fn() }))
jest.mock('@/modules/shared/system/edit-permission', () => ({
    getOutsideResponsibilityNote: jest.fn(),
    markSystemEditConfirmed: jest.fn(),
}))
jest.mock('@/modules/shared/system/system-detail', () => ({ useSystemDetail: jest.fn() }))
jest.mock('../mutations/useDeleteSystem', () => ({ useDeleteSystem: jest.fn() }))
jest.mock('../queries/useSystemHierarchy', () => ({ useSystemHierarchy: jest.fn() }))
jest.mock('../useHierarchyNavigation', () => ({ useHierarchyNavigation: jest.fn() }))
jest.mock('sonner', () => ({ toast: { promise: jest.fn() } }))
jest.mock('react-intl', () => ({
    useIntl: () => ({
        formatMessage: ({ id }: { id: string }, values?: Record<string, unknown>) =>
            [id, values?.name, values?.items].filter(v => v != null).join('|'),
    }),
}))

const mockUsePermission = usePermission as jest.Mock
const mockGetOutsideNote = getOutsideResponsibilityNote as jest.Mock
const mockMarkConfirmed = markSystemEditConfirmed as jest.Mock
const mockUseWarningModal = useWarningModal as unknown as jest.Mock
const mockUseDeleteSystem = useDeleteSystem as jest.Mock
const mockUseSystemDetail = useSystemDetail as jest.Mock
const mockUseSystemHierarchy = useSystemHierarchy as jest.Mock
const mockUseHierarchyNavigation = useHierarchyNavigation as jest.Mock
const mockToastPromise = toast.promise as jest.Mock

let mutateAsync: jest.Mock
let clearSelection: jest.Mock
let lastConfirmMessage: string | undefined

const setNavigation = (overrides: Record<string, unknown> = {}) => {
    mockUseHierarchyNavigation.mockReturnValue({
        selectedParentUid: null,
        selectedLeafUid: null,
        clearSelection,
        ...overrides,
    })
}

beforeEach(() => {
    jest.clearAllMocks()
    mutateAsync = jest.fn().mockResolvedValue({})
    clearSelection = jest.fn()
    lastConfirmMessage = undefined

    mockUsePermission.mockReturnValue(true)
    // Responsible by default (no extra note); overridden per test.
    mockGetOutsideNote.mockResolvedValue(null)
    // withWarningModal(cb, msg) → trigger that runs cb immediately (simulating confirm)
    mockUseWarningModal.mockReturnValue(
        (cb: (...args: unknown[]) => void, msg?: string) =>
            (...args: unknown[]) => {
                lastConfirmMessage = msg
                cb(...args)
            },
    )
    mockUseDeleteSystem.mockReturnValue({ mutateAsync, isPending: false })
    mockUseSystemDetail.mockReturnValue({ system: null })
    mockUseSystemHierarchy.mockReturnValue({ nodes: [] })
    setNavigation()
})

const getToastHandlers = () => {
    const [, handlers] = mockToastPromise.mock.calls[0]
    return handlers as {
        loading: string
        success: () => string
        error: (error: unknown) => string
    }
}

describe('useDeleteSystemAction', () => {
    it('does nothing when the user lacks edit permission', async () => {
        mockUsePermission.mockReturnValue(false)
        const { result } = renderHook(() => useDeleteSystemAction())

        await act(async () => result.current.handleDeleteSystem('sys-1', 'Pump A'))

        expect(mockToastPromise).not.toHaveBeenCalled()
        expect(mutateAsync).not.toHaveBeenCalled()
    })

    it('ignores re-entry while a delete is already in flight', async () => {
        mockUseDeleteSystem.mockReturnValue({ mutateAsync, isPending: true })
        const { result } = renderHook(() => useDeleteSystemAction())

        await act(async () => result.current.handleDeleteSystem('sys-1', 'Pump A'))

        expect(mockToastPromise).not.toHaveBeenCalled()
        expect(mutateAsync).not.toHaveBeenCalled()
    })

    it('confirms with recursive wording then deletes via the mutation', async () => {
        const { result } = renderHook(() => useDeleteSystemAction())

        await act(async () => result.current.handleDeleteSystem('sys-1', 'Pump A'))

        expect(lastConfirmMessage).toBe('systemHierarchy.delete.confirm|Pump A')
        expect(mutateAsync).toHaveBeenCalledWith({ uid: 'sys-1', parentUid: undefined })
        expect(mockToastPromise).toHaveBeenCalledTimes(1)
    })

    it('resets selection on success when the deleted system is currently open', async () => {
        setNavigation({ selectedLeafUid: 'sys-1' })
        const { result } = renderHook(() => useDeleteSystemAction())

        await act(async () => result.current.handleDeleteSystem('sys-1', 'Pump A'))
        const { success } = getToastHandlers()
        const successMessage = success()

        expect(clearSelection).toHaveBeenCalledTimes(1)
        expect(successMessage).toBe('systemHierarchy.delete.success|Pump A')
    })

    it('resets selection when the deleted system is an ancestor of the open node', async () => {
        mockUseSystemHierarchy.mockReturnValue({
            nodes: [{ uid: 'root', children: [{ uid: 'child', children: [] }] }],
        })
        setNavigation({ selectedParentUid: 'child' })
        const { result } = renderHook(() => useDeleteSystemAction())

        await act(async () => result.current.handleDeleteSystem('root', 'Root'))
        getToastHandlers().success()

        expect(clearSelection).toHaveBeenCalledTimes(1)
    })

    it('resets selection when the deleted system is an ancestor of the open detail leaf', async () => {
        // Leaf opened via selectLeaf — parent stays on an unrelated root.
        mockUseSystemDetail.mockReturnValue({
            system: { parentPath: [{ uid: 'root' }, { uid: 'mid' }] },
        })
        mockUseSystemHierarchy.mockReturnValue({ nodes: [] })
        setNavigation({ selectedLeafUid: 'leaf-x', selectedParentUid: 'unrelated-root' })
        const { result } = renderHook(() => useDeleteSystemAction())

        await act(async () => result.current.handleDeleteSystem('mid', 'Mid'))
        getToastHandlers().success()

        expect(clearSelection).toHaveBeenCalledTimes(1)
    })

    it('does not reset selection when an unrelated system is deleted', async () => {
        setNavigation({ selectedParentUid: 'other', selectedLeafUid: 'other' })
        const { result } = renderHook(() => useDeleteSystemAction())

        await act(async () => result.current.handleDeleteSystem('sys-1', 'Pump A'))
        getToastHandlers().success()

        expect(clearSelection).not.toHaveBeenCalled()
    })

    it('lists the blocking physical items on a 409 conflict', async () => {
        const { result } = renderHook(() => useDeleteSystemAction())

        await act(async () => result.current.handleDeleteSystem('sys-1', 'Pump A'))
        const message = getToastHandlers().error({
            response: {
                status: 409,
                data: [{ itemName: 'Item A' }, { itemName: 'Item B' }],
            },
        })

        expect(message).toBe('systemHierarchy.delete.conflict|Pump A|Item A, Item B')
    })

    it('caps the listed items and appends a locale-neutral overflow count', async () => {
        const { result } = renderHook(() => useDeleteSystemAction())

        await act(async () => result.current.handleDeleteSystem('sys-1', 'Pump A'))
        const message = getToastHandlers().error({
            response: {
                status: 409,
                data: [
                    { itemName: 'Item A' },
                    { itemName: 'Item B' },
                    { itemName: 'Item C' },
                    { itemName: 'Item D' },
                ],
            },
        })

        expect(message).toBe('systemHierarchy.delete.conflict|Pump A|Item A, Item B, Item C (+1)')
    })

    it('uses the generic conflict message when the 409 body is empty', async () => {
        const { result } = renderHook(() => useDeleteSystemAction())

        await act(async () => result.current.handleDeleteSystem('sys-1', 'Pump A'))
        const message = getToastHandlers().error({ response: { status: 409, data: [] } })

        expect(message).toBe('systemHierarchy.delete.conflictGeneric|Pump A')
    })

    it('shows the API message when the system is a Stock/Trash container', async () => {
        const { result } = renderHook(() => useDeleteSystemAction())

        await act(async () => result.current.handleDeleteSystem('sys-1', 'Pump A'))
        const message = getToastHandlers().error({
            response: {
                status: 409,
                data: { code: 'CONTAINER', message: 'Pump A is the Stock container' },
            },
        })

        expect(message).toBe('Pump A is the Stock container')
    })

    it('uses the generic error message for non-409 failures', async () => {
        const { result } = renderHook(() => useDeleteSystemAction())

        await act(async () => result.current.handleDeleteSystem('sys-1', 'Pump A'))
        const message = getToastHandlers().error({ response: { status: 500 } })

        expect(message).toBe('systemHierarchy.delete.error|Pump A')
    })

    it('does not prompt separately when responsible', async () => {
        const { result } = renderHook(() => useDeleteSystemAction())

        await act(async () => result.current.handleDeleteSystem('sys-1', 'Pump A'))

        expect(lastConfirmMessage).toBe('systemHierarchy.delete.confirm|Pump A')
        expect(mockMarkConfirmed).not.toHaveBeenCalled()
        expect(mutateAsync).toHaveBeenCalled()
    })

    // soft lock: not being responsible never blocks — the note joins the one confirm
    it('merges the outside-responsibility note into the delete confirm and remembers it', async () => {
        mockGetOutsideNote.mockResolvedValue('NOT_RESPONSIBLE')
        const { result } = renderHook(() => useDeleteSystemAction())

        await act(async () => result.current.handleDeleteSystem('sys-1', 'Pump A'))

        expect(mockGetOutsideNote).toHaveBeenCalledWith(
            expect.anything(),
            'sys-1',
            expect.any(Function),
        )
        expect(lastConfirmMessage).toBe('systemHierarchy.delete.confirm|Pump A NOT_RESPONSIBLE')
        expect(mockMarkConfirmed).toHaveBeenCalledWith('sys-1')
        expect(mutateAsync).toHaveBeenCalledWith({ uid: 'sys-1', parentUid: undefined })
    })

    it('passes the row parent so its detail (subsystem count) refreshes', async () => {
        const { result } = renderHook(() => useDeleteSystemAction())

        await act(async () => result.current.handleDeleteSystem('leaf-1', 'Pump A', 'parent-1'))

        expect(mutateAsync).toHaveBeenCalledWith({ uid: 'leaf-1', parentUid: 'parent-1' })
    })

    it('falls back to the selected tree node as parent', async () => {
        setNavigation({ selectedParentUid: 'selected' })
        const { result } = renderHook(() => useDeleteSystemAction())

        await act(async () => result.current.handleDeleteSystem('leaf-1', 'Pump A'))

        expect(mutateAsync).toHaveBeenCalledWith({ uid: 'leaf-1', parentUid: 'selected' })
    })

    it('notifies onDeleted after a successful delete', async () => {
        const onDeleted = jest.fn()
        const { result } = renderHook(() => useDeleteSystemAction({ onDeleted }))

        await act(async () => result.current.handleDeleteSystem('sys-1', 'Pump A'))
        getToastHandlers().success()

        expect(onDeleted).toHaveBeenCalledWith('sys-1')
    })
})

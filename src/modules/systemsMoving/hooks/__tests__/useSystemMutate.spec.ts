import { act, renderHook } from '@testing-library/react'

import { useGraphQLMutation } from '@/hooks/fetch/useGraphQL'

import { buildSystemFieldsUpdate, useSystemMutation } from '../useSystemMutate'

jest.mock('@/hooks/fetch/useGraphQL', () => ({
    useGraphQLMutation: jest.fn(),
}))

jest.mock('sonner', () => ({
    toast: { promise: jest.fn() },
}))

jest.mock('react-intl', () => ({
    useIntl: () => ({
        formatMessage: ({ id }: { id: string }, values?: Record<string, string>) =>
            values ? `${id}|${Object.values(values).join('|')}` : id,
    }),
}))

import { toast } from 'sonner'

const mockUseGraphQLMutation = useGraphQLMutation as jest.Mock
const mockToastPromise = toast.promise as unknown as jest.Mock

let updateMutateAsync: jest.Mock
let moveMutateAsync: jest.Mock
let callOrder: string[]

const input = {
    systemName: 'Pump',
    targetName: 'Hall A',
    move: { systemUid: 's1', newParentUid: 'p2', oldParentUid: 'p1' },
    update: { where: { uid: 's1' }, update: { name: 'Pump 2', description: 'desc' } },
}

const toastError = (error: unknown): string => mockToastPromise.mock.calls[0][1].error(error)

beforeEach(() => {
    jest.clearAllMocks()
    callOrder = []
    updateMutateAsync = jest.fn(async () => {
        callOrder.push('update')
    })
    moveMutateAsync = jest.fn(async () => {
        callOrder.push('move')
    })
    mockUseGraphQLMutation
        .mockReturnValueOnce({ mutateAsync: updateMutateAsync, isPending: false })
        .mockReturnValueOnce({ mutateAsync: moveMutateAsync, isPending: false })
})

describe('useSystemMutation (systemsMoving)', () => {
    it('moves first, then saves the fields', async () => {
        const { result } = renderHook(() => useSystemMutation())

        let outcome
        await act(async () => {
            outcome = await result.current.moveAndSave(input)
        })

        expect(callOrder).toEqual(['move', 'update'])
        expect(moveMutateAsync).toHaveBeenCalledWith(input.move)
        expect(updateMutateAsync).toHaveBeenCalledWith(input.update)
        expect(outcome).toEqual({ moved: true, fieldsSaved: true })
        expect(mockToastPromise).toHaveBeenCalledTimes(1)
    })

    it('stops without saving the fields when the move fails', async () => {
        moveMutateAsync.mockRejectedValue(new Error('locked'))
        const { result } = renderHook(() => useSystemMutation())

        let outcome
        await act(async () => {
            outcome = await result.current.moveAndSave(input)
        })

        expect(updateMutateAsync).not.toHaveBeenCalled()
        expect(outcome).toEqual({ moved: false, fieldsSaved: false })
    })

    it('reports a moved system whose field save failed', async () => {
        updateMutateAsync.mockRejectedValue(new Error('bad zone'))
        const { result } = renderHook(() => useSystemMutation())

        let outcome
        await act(async () => {
            outcome = await result.current.moveAndSave(input)
        })

        expect(outcome).toEqual({ moved: true, fieldsSaved: false })
    })

    it('error toast tells which step failed', async () => {
        moveMutateAsync.mockRejectedValue(new Error('locked'))
        const { result } = renderHook(() => useSystemMutation())
        await act(async () => {
            await result.current.moveAndSave(input)
        })

        const rejection = await mockToastPromise.mock.calls[0][0].catch((e: unknown) => e)
        expect(toastError(rejection)).toContain('moveFailed')
        expect(toastError(rejection)).toContain('locked')
    })

    it('error toast for a failed field save says the system was moved', async () => {
        updateMutateAsync.mockRejectedValue(new Error('bad zone'))
        const { result } = renderHook(() => useSystemMutation())
        await act(async () => {
            await result.current.moveAndSave(input)
        })

        const rejection = await mockToastPromise.mock.calls[0][0].catch((e: unknown) => e)
        expect(toastError(rejection)).toContain('movedButFieldsFailed')
        expect(toastError(rejection)).toContain('bad zone')
    })

    it('uses the GraphQL error message instead of the raw request dump', async () => {
        moveMutateAsync.mockRejectedValue(
            Object.assign(new Error('Failed to move: {"response":{...},"request":{...}}'), {
                response: { errors: [{ message: 'Failed to move system: no parent' }] },
            }),
        )
        const { result } = renderHook(() => useSystemMutation())
        await act(async () => {
            await result.current.moveAndSave(input)
        })

        const rejection = await mockToastPromise.mock.calls[0][0].catch((e: unknown) => e)
        expect(toastError(rejection)).toContain('Failed to move system: no parent')
        expect(toastError(rejection)).not.toContain('request')
    })

    it('loading is true if either update or move is pending', () => {
        mockUseGraphQLMutation.mockReset()
        mockUseGraphQLMutation
            .mockReturnValueOnce({ mutateAsync: jest.fn(), isPending: true })
            .mockReturnValueOnce({ mutateAsync: jest.fn(), isPending: false })
        const { result } = renderHook(() => useSystemMutation())
        expect(result.current.loading).toBe(true)
    })
})

describe('buildSystemFieldsUpdate', () => {
    it('includes name and description', () => {
        const update = buildSystemFieldsUpdate(
            { uid: 's1', name: 'Old', description: 'old desc' } as any,
            { name: 'New', description: 'new desc' },
        )
        expect(update.where).toEqual({ uid: 's1' })
        expect(update.update.name).toBe('New')
        expect(update.update.description).toBe('new desc')
    })

    it('reconnects zone / responsible / location', () => {
        const update = buildSystemFieldsUpdate(
            {
                uid: 's1',
                name: 'Old',
                zone: { uid: 'z-old', name: '' },
                responsible: { uid: 'e-old', name: '' },
                location: { uid: 'l-old', name: '' },
            } as any,
            {
                name: 'Old',
                zone: { uid: 'z-new', name: '' },
                responsible: { uid: 'e-new', name: '' },
                location: { uid: 'l-new', name: '' },
            },
        )
        expect(update.update.zone).toEqual({
            connect: { where: { node: { uid: 'z-new' } } },
            disconnect: { where: { node: { uid: 'z-old' } } },
        })
        expect(update.update.responsible?.connect).toEqual({ where: { node: { uid: 'e-new' } } })
        expect(update.update.location?.connect).toEqual({ where: { node: { code: 'l-new' } } })
    })
})

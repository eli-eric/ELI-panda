import { fireEvent, screen, waitFor } from '@testing-library/react'

import { useDynamicModalStore } from '@/store/useDynamicModalStore'
import { renderWithProviders } from '@/testutils/wrappers/renderWithProviders'

import { SystemMovingEditForm } from '../system-moving-edit.form'

const mockMoveAndSave = jest.fn()
const mockClear = jest.fn()

jest.mock('../../hooks/useSystemMutate', () => ({
    ...jest.requireActual('../../hooks/useSystemMutate'),
    useSystemMutation: () => ({ moveAndSave: mockMoveAndSave, loading: false }),
}))

jest.mock('@/modules/systems/hooks/useSystems', () => ({
    useSystems: () => ({ mutate: jest.fn(), query: {} }),
}))

jest.mock('../../store/useSystemMovingStore', () => ({
    useSystemMovingStore: () => ({
        tableIdLeft: 'systems-left',
        tableIdRight: 'systems-right',
        clear: mockClear,
    }),
}))

jest.mock('../SystemMoving.form', () => ({
    SystemMovingForm: () => <div data-testid="moving-fields" />,
}))

jest.mock('@/components/sheet-form-buttons', () => ({
    SheetFormButtons: ({ onSubmit }: { onSubmit: () => void }) => (
        <button type="button" data-testid="save" aria-label="save" onClick={onSubmit} />
    ),
}))

const childSystem = {
    uid: 'child',
    name: 'Pump',
    description: 'Old description',
    tableId: 'systems-left',
    parentPath: [{ uid: 'old-parent', name: 'Old parent' }],
} as any

const parentSystem = {
    uid: 'new-parent',
    name: 'Hall A',
    tableId: 'systems-right',
} as any

const closeModal = jest.fn()

beforeEach(() => {
    jest.clearAllMocks()
    useDynamicModalStore.setState({ closeModal } as any)
})

const renderForm = () =>
    renderWithProviders(
        <SystemMovingEditForm childSystem={childSystem} parentSystem={parentSystem} />,
    )

describe('SystemMovingEditForm', () => {
    it('sends the move and the field update incl. description', async () => {
        mockMoveAndSave.mockResolvedValue({ moved: true, fieldsSaved: true })
        renderForm()

        fireEvent.click(screen.getByTestId('save'))

        await waitFor(() => expect(mockMoveAndSave).toHaveBeenCalledTimes(1))
        const input = mockMoveAndSave.mock.calls[0][0]
        expect(input.move).toEqual({
            systemUid: 'child',
            newParentUid: 'new-parent',
            oldParentUid: 'old-parent',
        })
        expect(input.update.update.description).toBe('Old description')
        expect(input.update.update.name).toBe('Pump')
    })

    it('closes the dialog once the system is moved', async () => {
        mockMoveAndSave.mockResolvedValue({ moved: true, fieldsSaved: false })
        renderForm()

        fireEvent.click(screen.getByTestId('save'))

        await waitFor(() => expect(closeModal).toHaveBeenCalledWith('system-moving-dialog'))
        expect(mockClear).toHaveBeenCalled()
    })

    it('keeps the dialog open when the move failed', async () => {
        mockMoveAndSave.mockResolvedValue({ moved: false, fieldsSaved: false })
        renderForm()

        fireEvent.click(screen.getByTestId('save'))

        await waitFor(() => expect(mockMoveAndSave).toHaveBeenCalled())
        expect(closeModal).not.toHaveBeenCalled()
        expect(mockClear).not.toHaveBeenCalled()
    })
})

import { fireEvent, screen, waitFor } from '@testing-library/react'

import { makeSystemDetail } from '@/testutils/factories/systemDetail'
import { renderWithProviders } from '@/testutils/wrappers/renderWithProviders'

import { useSystemFieldSave } from '../../hooks/useSystemFieldSave'
import { SystemTreeNodeField } from '../SystemDetailFields.cont'

jest.mock('../../hooks/useSystemFieldSave', () => ({
    ...jest.requireActual('../../hooks/useSystemFieldSave'),
    useSystemFieldSave: jest.fn(),
}))

const mockUseSystemFieldSave = useSystemFieldSave as jest.Mock

let saveSystem: jest.Mock

const statistics = (directSubsystemsCount: number) => ({
    ...makeSystemDetail().statistics,
    directSubsystemsCount,
})

const setup = (readOnly = false) => {
    saveSystem = jest.fn().mockResolvedValue(undefined)
    mockUseSystemFieldSave.mockReturnValue({ saveSystem, readOnly, isPending: false })
}

describe('SystemTreeNodeField', () => {
    it('reflects the current flag', () => {
        setup()
        renderWithProviders(
            <SystemTreeNodeField
                system={makeSystemDetail({ parentUid: 'parent', isTreeNode: true })}
            />,
        )

        expect(screen.getByRole('switch', { name: 'Folder (show in tree)' })).toBeChecked()
    })

    it('saves isTreeNode through the system patch', async () => {
        setup()
        renderWithProviders(
            <SystemTreeNodeField
                system={makeSystemDetail({ parentUid: 'parent', isTreeNode: false })}
            />,
        )

        fireEvent.click(screen.getByRole('switch'))

        await waitFor(() => expect(saveSystem).toHaveBeenCalledWith({ isTreeNode: true }))
    })

    it('swallows a rejected save (declined soft lock / server error already toasted)', async () => {
        setup()
        saveSystem.mockRejectedValue(new Error('declined'))
        renderWithProviders(
            <SystemTreeNodeField
                system={makeSystemDetail({ parentUid: 'parent', isTreeNode: true })}
            />,
        )

        fireEvent.click(screen.getByRole('switch'))

        await waitFor(() => expect(saveSystem).toHaveBeenCalledWith({ isTreeNode: false }))
    })

    it('is disabled with an explanation while the folder has subsystems', () => {
        setup()
        renderWithProviders(
            <SystemTreeNodeField
                system={makeSystemDetail({
                    parentUid: 'parent',
                    isTreeNode: true,
                    statistics: statistics(2),
                })}
            />,
        )

        expect(screen.getByRole('switch')).toBeDisabled()
        expect(screen.getByTestId('system-tree-node-locked')).toBeInTheDocument()
    })

    it('is enabled for an empty folder', () => {
        setup()
        renderWithProviders(
            <SystemTreeNodeField
                system={makeSystemDetail({
                    parentUid: 'parent',
                    isTreeNode: true,
                    statistics: statistics(0),
                })}
            />,
        )

        expect(screen.getByRole('switch')).toBeEnabled()
        expect(screen.queryByTestId('system-tree-node-locked')).not.toBeInTheDocument()
    })

    it('is disabled without the edit role', () => {
        setup(true)
        renderWithProviders(
            <SystemTreeNodeField system={makeSystemDetail({ parentUid: 'parent' })} />,
        )

        expect(screen.getByRole('switch')).toBeDisabled()
    })

    it('is disabled with an explanation for a top-level system', () => {
        setup()
        renderWithProviders(<SystemTreeNodeField system={makeSystemDetail({ parentUid: null })} />)

        expect(screen.getByRole('switch')).toBeDisabled()
        expect(screen.getByTestId('system-tree-node-locked')).toHaveAttribute(
            'data-lock-reason',
            'root',
        )
    })
})

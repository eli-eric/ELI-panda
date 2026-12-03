import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { IntlProvider } from 'react-intl'

import { LeavesTableComponent } from '../LeavesTable.comp'

// PandaTableV2 is virtualized and renders nothing in jsdom — stub it with a
// plain table that drives getRowProps so the context-menu wiring is what's tested.
jest.mock('@/modules/shared/table/pandaTableV2/PandaTableV2', () => ({
    PandaTableV2: ({ data, getRowProps }: any) => (
        <table>
            <tbody>
                {(data ?? []).map((original: any) => {
                    const { onClick, onContextMenu, className } = getRowProps({ original })
                    return (
                        <tr
                            key={original.uid}
                            data-testid={`row-${original.uid}`}
                            onClick={onClick}
                            onContextMenu={onContextMenu}
                            className={className}
                        >
                            <td>{original.name}</td>
                        </tr>
                    )
                })}
            </tbody>
        </table>
    ),
}))

jest.mock('@/modules/shared/table/PaginationV2', () => ({ PaginationV2: () => null }))

const leaves = [
    { uid: 'leaf-1', name: 'Pump A', systemLevel: 'KEY_SYSTEMS' },
    { uid: 'leaf-2', name: 'Valve B', systemLevel: 'SUBSYSTEMS_AND_PARTS', parentUid: 'p-2' },
    { uid: 'leaf-trash', name: 'Bin', systemLevel: 'TRASH' },
]

const tableMessages = {
    'systemHierarchy.delete.menuItem': 'Delete System',
    'systemHierarchy.treeNode.convertToFolder': 'Convert to folder',
    'systemHierarchy.treeNode.createSubsystem': 'Create subsystem',
}

const coverageLeaves = [
    { uid: 'under', name: 'Under covered', statistics: { sp_coverage: 0.5 } },
    { uid: 'covered', name: 'Covered', statistics: { sp_coverage: 1 } },
    { uid: 'no-requirement', name: 'No requirement', statistics: {} },
]

const renderTable = (props: Partial<React.ComponentProps<typeof LeavesTableComponent>> = {}) =>
    render(
        <IntlProvider locale="en" messages={tableMessages}>
            <LeavesTableComponent
                data={leaves as never}
                totalCount={leaves.length}
                isLoading={false}
                isInitialLoad={false}
                onRowClick={jest.fn()}
                table={{} as never}
                canEdit
                onDeleteSystem={jest.fn()}
                {...props}
            />
        </IntlProvider>,
    )

describe('LeavesTableComponent context menu', () => {
    it('enables Delete and calls handler with the right-clicked row uid and name', () => {
        const onDeleteSystem = jest.fn()
        renderTable({ onDeleteSystem })

        fireEvent.contextMenu(screen.getByTestId('row-leaf-2'))
        const deleteItem = screen.getByTestId('context-delete-system')
        expect(deleteItem).not.toHaveAttribute('data-disabled')

        fireEvent.click(deleteItem)
        expect(onDeleteSystem).toHaveBeenCalledWith('leaf-2', 'Valve B', 'p-2')
    })

    it('disables Delete when right-clicking outside a row (no row captured)', () => {
        renderTable()

        fireEvent.contextMenu(screen.getByTestId('system-hierarchy-leaves-table'))
        expect(screen.getByTestId('context-delete-system')).toHaveAttribute('data-disabled')
    })

    it('disables Delete when the user cannot edit', () => {
        renderTable({ canEdit: false })

        fireEvent.contextMenu(screen.getByTestId('row-leaf-1'))
        expect(screen.getByTestId('context-delete-system')).toHaveAttribute('data-disabled')
    })

    it('does not wrap in a context menu when no delete handler is provided', () => {
        renderTable({ onDeleteSystem: undefined })

        fireEvent.contextMenu(screen.getByTestId('row-leaf-1'))
        expect(screen.queryByTestId('context-delete-system')).not.toBeInTheDocument()
    })
})

describe('LeavesTableComponent folder actions', () => {
    it('converts the right-clicked row to a folder', () => {
        const onConvertToFolder = jest.fn()
        renderTable({ onConvertToFolder })

        fireEvent.contextMenu(screen.getByTestId('row-leaf-1'))
        fireEvent.click(screen.getByTestId('context-convert-to-folder'))

        expect(onConvertToFolder).toHaveBeenCalledWith('leaf-1', 'Pump A')
    })

    it('creates a subsystem under the right-clicked row with its level', () => {
        const onCreateSubsystem = jest.fn()
        renderTable({ onCreateSubsystem })

        fireEvent.contextMenu(screen.getByTestId('row-leaf-2'))
        fireEvent.click(screen.getByTestId('context-create-system'))

        expect(onCreateSubsystem).toHaveBeenCalledWith('leaf-2', 'Valve B', 'SUBSYSTEMS_AND_PARTS')
    })

    it('disables Create subsystem when the level allows no children', () => {
        const onCreateSubsystem = jest.fn()
        renderTable({ onCreateSubsystem })

        fireEvent.contextMenu(screen.getByTestId('row-leaf-trash'))
        const item = screen.getByTestId('context-create-system')
        expect(item).toHaveAttribute('data-disabled')
        fireEvent.click(item)
        expect(onCreateSubsystem).not.toHaveBeenCalled()
    })

    it('disables both actions without edit rights', () => {
        renderTable({ canEdit: false, onConvertToFolder: jest.fn(), onCreateSubsystem: jest.fn() })

        fireEvent.contextMenu(screen.getByTestId('row-leaf-1'))
        expect(screen.getByTestId('context-convert-to-folder')).toHaveAttribute('data-disabled')
        expect(screen.getByTestId('context-create-system')).toHaveAttribute('data-disabled')
    })

    it('opens the menu with only folder actions when no delete handler is provided', () => {
        renderTable({ onDeleteSystem: undefined, onConvertToFolder: jest.fn() })

        fireEvent.contextMenu(screen.getByTestId('row-leaf-1'))
        expect(screen.getByTestId('context-convert-to-folder')).toBeInTheDocument()
        expect(screen.queryByTestId('context-delete-system')).not.toBeInTheDocument()
    })
})

describe('LeavesTableComponent coverage coloring', () => {
    beforeEach(() => {
        renderTable({ data: coverageLeaves as never })
    })

    it('marks rows below full spare-parts coverage', () => {
        expect(screen.getByTestId('row-under')).toHaveClass('text-red-500', 'font-bold')
    })

    it('leaves covered rows and rows without a requirement unmarked', () => {
        expect(screen.getByTestId('row-covered')).not.toHaveClass('text-red-500')
        expect(screen.getByTestId('row-no-requirement')).not.toHaveClass('text-red-500')
    })
})

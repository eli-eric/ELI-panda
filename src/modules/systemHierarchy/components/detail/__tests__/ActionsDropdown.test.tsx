import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { IntlProvider } from 'react-intl'

import { openItemAssignModal } from '@/modules/shared/form/itemAssign/item-assign.modal'
import { openItemMoveModal } from '@/modules/shared/form/itemMoving/item-move.modal'
import type { SystemDetail } from '@/modules/shared/system/system-detail'
import { makeSystemDetail } from '@/testutils/factories/systemDetail'
import { SystemLevel } from '@/types/constants/systemLevel'

import { ActionsDropdown } from '../ActionsDropdown.comp'
import { openSetMinimalSparesModal } from '../set-minimal-spares.modal'

jest.mock('@/modules/shared/form/itemMoving/item-move.modal', () => ({
    openItemMoveModal: jest.fn(),
}))
jest.mock('@/modules/shared/form/itemAssign/item-assign.modal', () => ({
    openItemAssignModal: jest.fn(),
}))
jest.mock('../set-minimal-spares.modal', () => ({
    openSetMinimalSparesModal: jest.fn(),
}))

let mockPlacementV2 = false
jest.mock('@/modules/shared/system/item-placement/utils/featureFlag', () => ({
    isItemPlacementEnabled: () => mockPlacementV2,
}))
const mockOpenPlacement = jest.fn()
jest.mock('@/modules/shared/system/item-placement/hooks/useOpenPlacementDialog', () => ({
    useOpenPlacementDialog: () => mockOpenPlacement,
}))

const mockCreateSubsystem = jest.fn()
jest.mock('../../../hooks/useCreateSubsystemAction', () => ({
    useCreateSubsystemAction: () => ({ handleCreateSubsystem: mockCreateSubsystem }),
}))

const mockAssignSpares = jest.fn()
jest.mock('@/modules/shared/hooks/useAssignSparesNavigation', () => ({
    useAssignSparesNavigation: () => mockAssignSpares,
}))

// role gate only — responsibility is a soft lock and never disables actions
const mockHasEditRole = jest.fn()
jest.mock('@/hooks/usePermission', () => ({
    __esModule: true,
    usePermission: () => mockHasEditRole(),
    default: () => mockHasEditRole(),
}))

// Mock Radix dropdown to render content directly (avoids portal/pointer issues)
jest.mock('@/components/ui/dropdown-menu', () => ({
    DropdownMenu: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DropdownMenuContent: ({ children, ...props }: { children: React.ReactNode }) => (
        <div {...props}>{children}</div>
    ),
    DropdownMenuItem: ({
        children,
        onClick,
        ...props
    }: {
        children: React.ReactNode
        onClick?: () => void
    }) => (
        <button onClick={onClick} {...props}>
            {children}
        </button>
    ),
}))

const messages: Record<string, string> = {
    'systemHierarchy.detail.moveItem': 'Move Item',
    'systemHierarchy.detail.assignSpares': 'Assign Spares',
    'systemHierarchy.detail.setMinimalSpares': 'Set Minimal Spares',
    'systemHierarchy.detail.assignItem': 'Assign Item',
    'systemHierarchy.detail.createSubsystem': 'Create subsystem',
    'itemPlacement.actions.move': 'Move item…',
    'itemPlacement.actions.replace': 'Replace item…',
    'itemPlacement.actions.add': 'Add item…',
}

const baseSystem = makeSystemDetail({ uid: 'sys-1', name: 'Test System', systemCode: 'SYS-001' })

const systemWithPhysicalItem = makeSystemDetail({
    ...baseSystem,
    physicalItem: {
        uid: 'pi-1',
        eun: 'EUN-1',
        name: 'Physical Item 1',
        serialNumber: null,
        notes: null,
        price: null,
        currency: null,
        printEUN: null,
        itemUsage: null,
        conditionStatus: null,
        catalogueItem: {
            uid: 'ci-1',
            name: 'Catalogue Item',
            catalogueNumber: 'CAT-001',
            category: null,
            supplier: null,
        },
    },
})

const renderDropdown = (system: SystemDetail, onSystemDeleted?: () => void) =>
    render(
        <IntlProvider locale="en" messages={messages}>
            <ActionsDropdown system={system} onSystemDeleted={onSystemDeleted} />
        </IntlProvider>,
    )

describe('ActionsDropdown', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        mockHasEditRole.mockReturnValue(true)
        mockPlacementV2 = false
    })

    describe('item placement (enableItemPlacementV2)', () => {
        beforeEach(() => {
            mockPlacementV2 = true
        })

        it('offers Move / Replace instead of the legacy Move Item when the system has an item', () => {
            renderDropdown(systemWithPhysicalItem)
            expect(screen.getByText('Move item…')).toBeInTheDocument()
            expect(screen.getByText('Replace item…')).toBeInTheDocument()
            expect(screen.queryByText('Move Item')).not.toBeInTheDocument()
            expect(screen.queryByText('Add item…')).not.toBeInTheDocument()
        })

        it('offers Add instead of the legacy Assign Item on an empty system', () => {
            renderDropdown(baseSystem)
            expect(screen.getByText('Add item…')).toBeInTheDocument()
            expect(screen.queryByText('Assign Item')).not.toBeInTheDocument()
            expect(screen.queryByText('Move item…')).not.toBeInTheDocument()
        })

        it('never offers Add on a Stock / Trash container', () => {
            renderDropdown(makeSystemDetail({ ...baseSystem, isContainer: 'STOCK' }))
            expect(screen.queryByText('Add item…')).not.toBeInTheDocument()
        })

        it('opens the placement dialog for this system', () => {
            renderDropdown(systemWithPhysicalItem)
            fireEvent.click(screen.getByText('Replace item…'))
            expect(mockOpenPlacement).toHaveBeenCalledWith(
                expect.objectContaining({ mode: 'replace', systemUid: 'sys-1' }),
            )
            expect(openItemMoveModal).not.toHaveBeenCalled()
        })

        it('leaves the detail when the move deleted this system', () => {
            const onSystemDeleted = jest.fn()
            renderDropdown(systemWithPhysicalItem, onSystemDeleted)
            fireEvent.click(screen.getByText('Move item…'))
            const { onSuccess } = mockOpenPlacement.mock.calls[0][0]
            onSuccess({ deletedSystems: [{ system: { uid: 'other' }, reason: 'AFTER_MOVE' }] })
            expect(onSystemDeleted).not.toHaveBeenCalled()
            onSuccess({ deletedSystems: [{ system: { uid: 'sys-1' }, reason: 'AFTER_MOVE' }] })
            expect(onSystemDeleted).toHaveBeenCalledTimes(1)
        })

        it('is disabled without the SYSTEM_EDIT role', () => {
            mockHasEditRole.mockReturnValue(false)
            renderDropdown(systemWithPhysicalItem)
            expect(screen.getByText('Move item…').closest('button')).toBeDisabled()
            expect(screen.getByText('Replace item…').closest('button')).toBeDisabled()
        })
    })

    it('renders Move Item when system has physicalItem', () => {
        renderDropdown(systemWithPhysicalItem)
        expect(screen.getByText('Move Item')).toBeInTheDocument()
    })

    it('does not render Move Item when system has no physicalItem', () => {
        renderDropdown(baseSystem)
        expect(screen.queryByText('Move Item')).not.toBeInTheDocument()
    })

    it('renders Assign Item when system has no physicalItem', () => {
        renderDropdown(baseSystem)
        expect(screen.getByText('Assign Item')).toBeInTheDocument()
    })

    it('does not render Assign Item when system has physicalItem', () => {
        renderDropdown(systemWithPhysicalItem)
        expect(screen.queryByText('Assign Item')).not.toBeInTheDocument()
    })

    it('always renders Assign Spares', () => {
        renderDropdown(baseSystem)
        expect(screen.getByText('Assign Spares')).toBeInTheDocument()
    })

    it('calls openItemMoveModal on Move Item click', () => {
        renderDropdown(systemWithPhysicalItem)
        fireEvent.click(screen.getByText('Move Item'))
        expect(openItemMoveModal).toHaveBeenCalled()
    })

    it('calls openItemAssignModal on Assign Item click', () => {
        renderDropdown(baseSystem)
        fireEvent.click(screen.getByText('Assign Item'))
        expect(openItemAssignModal).toHaveBeenCalled()
    })

    it('calls assign spares handler on Assign Spares click', () => {
        renderDropdown(baseSystem)
        fireEvent.click(screen.getByText('Assign Spares'))
        expect(mockAssignSpares).toHaveBeenCalled()
    })

    // Visible even without spare parts — setting a minimum on a system with none
    // is what flags it as under-covered.
    it('always renders Set Minimal Spares', () => {
        renderDropdown(baseSystem)
        expect(screen.getByText('Set Minimal Spares')).toBeInTheDocument()
    })

    it('calls openSetMinimalSparesModal with the system and its current minimum', () => {
        const systemWithMinimum = makeSystemDetail({ ...baseSystem, minimalSpareParstCount: 0.25 })
        renderDropdown(systemWithMinimum)
        fireEvent.click(screen.getByText('Set Minimal Spares'))
        expect(openSetMinimalSparesModal).toHaveBeenCalledWith({
            system: systemWithMinimum,
            title: 'Set Minimal Spares',
            currentValue: 0.25,
        })
    })

    it('passes a null minimum for systems that have no requirement yet', () => {
        renderDropdown(baseSystem)
        fireEvent.click(screen.getByText('Set Minimal Spares'))
        expect(openSetMinimalSparesModal).toHaveBeenCalledWith(
            expect.objectContaining({ currentValue: null }),
        )
    })

    it('disables the actions without the SYSTEM_EDIT role', () => {
        mockHasEditRole.mockReturnValue(false)
        renderDropdown(systemWithPhysicalItem)
        expect(screen.getByText('Move Item').closest('button')).toBeDisabled()
        expect(screen.getByText('Assign Spares').closest('button')).toBeDisabled()
        expect(screen.getByText('Set Minimal Spares').closest('button')).toBeDisabled()
    })

    describe('Create subsystem', () => {
        const keySystem = makeSystemDetail({
            ...baseSystem,
            systemLevel: SystemLevel.KeySystems,
        })

        it('opens the create dialog under this system', () => {
            renderDropdown(keySystem)
            fireEvent.click(screen.getByText('Create subsystem'))
            expect(mockCreateSubsystem).toHaveBeenCalledWith(
                'sys-1',
                'Test System',
                SystemLevel.KeySystems,
            )
        })

        it('is hidden when the level takes no children', () => {
            renderDropdown(makeSystemDetail({ ...baseSystem, systemLevel: SystemLevel.Trash }))
            expect(screen.queryByText('Create subsystem')).not.toBeInTheDocument()
        })

        it('is hidden without a system level', () => {
            renderDropdown(baseSystem)
            expect(screen.queryByText('Create subsystem')).not.toBeInTheDocument()
        })

        it('is disabled without the SYSTEM_EDIT role', () => {
            mockHasEditRole.mockReturnValue(false)
            renderDropdown(keySystem)
            expect(screen.getByText('Create subsystem').closest('button')).toBeDisabled()
        })
    })
})

import { QueryClient } from '@tanstack/react-query'
import { fireEvent, screen } from '@testing-library/react'

import { makeSystemDetail } from '@/testutils/factories/systemDetail'
import { renderWithProviders } from '@/testutils/wrappers/renderWithProviders'

import { getSystemDetailQueryKey } from '../../hooks/queries/useSystemDetail'
import type { SpareSystemRef } from '../../types'
import { SparePartActions } from '../SparePartActions.comp'

const mockFlags: Record<string, boolean> = {}
jest.mock('@/config/featureFlags', () => ({
    isFeatureEnabled: (flag: string) => !!mockFlags[flag],
}))
const mockOpenPlacement = jest.fn()
jest.mock('@/modules/shared/system/item-placement/hooks/useOpenPlacementDialog', () => ({
    useOpenPlacementDialog: () => mockOpenPlacement,
}))
const mockOpenUseSpare = jest.fn()
jest.mock('@/modules/shared/system/use-spare/useSpareDialog', () => ({
    useSpareDialog: () => mockOpenUseSpare,
}))
jest.mock(
    '@/modules/shared/system/use-spare/components/spare-relationship-delete-button.comp',
    () => ({ SpareRelationshipDeleteButton: () => null }),
)
jest.mock('@/components/Tooltip', () => ({
    Tooltip: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

const SPARE: SpareSystemRef = {
    uid: 'spare-sys',
    name: 'Spare pump',
    systemCode: 'SP-1',
    systemLevel: null,
    parentPath: [{ uid: 'root', name: 'Root' }],
    location: null,
    physicalItem: {
        uid: 'spare-item',
        eun: 'EUN-S',
        itemUsage: { uid: 'u-spare', name: 'Spare Part' },
        catalogueItem: { uid: 'cat', catalogueNumber: 'C-1' },
    },
}

const renderActions = (currentHasItem: boolean) => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(
        getSystemDetailQueryKey('sys'),
        makeSystemDetail({
            uid: 'sys',
            physicalItem: currentHasItem ? systemItem : null,
        }),
    )
    renderWithProviders(<SparePartActions node={SPARE} currentSystemUid="sys" canEdit />, {
        queryClient,
    })
}

const systemItem = {
    uid: 'item-a',
    name: 'Pump',
    eun: 'EUN-A',
    serialNumber: null,
    notes: null,
    price: null,
    currency: null,
    printEUN: null,
    itemUsage: null,
    conditionStatus: null,
    catalogueItem: null,
}

beforeEach(() => {
    jest.clearAllMocks()
    Object.keys(mockFlags).forEach(key => delete mockFlags[key])
})

describe('SparePartActions — Use', () => {
    it('opens Replace with the spare item pre-selected when the new flow is on', () => {
        mockFlags.enableItemPlacementV2 = true
        renderActions(true)
        fireEvent.click(screen.getByTestId('spare-use-spare-sys'))
        expect(mockOpenPlacement).toHaveBeenCalledWith({
            mode: 'replace',
            systemUid: 'sys',
            preselectedItem: expect.objectContaining({
                uid: 'spare-item',
                eun: 'EUN-S',
                holder: expect.objectContaining({ uid: 'spare-sys', name: 'Spare pump' }),
            }),
        })
        expect(mockOpenUseSpare).not.toHaveBeenCalled()
    })

    it('opens Add when this system is empty', () => {
        mockFlags.enableItemPlacementV2 = true
        renderActions(false)
        fireEvent.click(screen.getByTestId('spare-use-spare-sys'))
        expect(mockOpenPlacement).toHaveBeenCalledWith(expect.objectContaining({ mode: 'add' }))
    })

    it('is enabled by the new flow even when legacy spare assignment is off', () => {
        mockFlags.enableItemPlacementV2 = true
        renderActions(true)
        expect(screen.getByTestId('spare-use-spare-sys')).toBeEnabled()
    })

    it('keeps the legacy Use spare wizard while the flag is off', () => {
        mockFlags.enableSparePartsAssignment = true
        renderActions(true)
        fireEvent.click(screen.getByTestId('spare-use-spare-sys'))
        expect(mockOpenUseSpare).toHaveBeenCalledWith({
            systemUid: 'sys',
            spareItemUid: 'spare-item',
            spareSystemUid: 'spare-sys',
        })
        expect(mockOpenPlacement).not.toHaveBeenCalled()
    })

    it('stays disabled with both flags off', () => {
        renderActions(true)
        expect(screen.getByTestId('spare-use-spare-sys')).toBeDisabled()
    })
})

import { screen } from '@testing-library/react'

import { FILE_TYPE } from '@/modules/shared/fileManager/types'
import type { SystemDetailPhysicalItem } from '@/modules/shared/system/system-detail'
import { makeSystemDetail } from '@/testutils/factories/systemDetail'
import { renderWithProviders } from '@/testutils/wrappers/renderWithProviders'

import { PhysicalItemTabContainer } from '../PhysicalItemTab.cont'

const mockFileManager = jest.fn()
jest.mock('@/modules/shared/fileManager/FileManager', () => ({
    __esModule: true,
    default: (props: Record<string, unknown>) => {
        mockFileManager(props)
        return <div data-testid="file-manager" />
    },
}))

const mockHasEditRole = jest.fn()
jest.mock('@/hooks/usePermission', () => ({
    __esModule: true,
    usePermission: () => mockHasEditRole(),
    default: () => mockHasEditRole(),
}))

jest.mock('@/modules/shared/system/system-detail', () => ({
    PhysicalItemFields: () => <div data-testid="physical-item-fields" />,
    CataloguePropertiesSection: () => <div data-testid="catalogue-properties" />,
    PhysicalItemOrdersSection: ({ physicalItemUid }: { physicalItemUid: string }) => (
        <div data-testid="physical-item-orders">{physicalItemUid}</div>
    ),
    PhysicalItemFilesSection: jest.requireActual(
        '@/modules/shared/system/system-detail/components/PhysicalItemFilesSection.cont',
    ).PhysicalItemFilesSection,
}))

const physicalItem: SystemDetailPhysicalItem = {
    uid: 'pi-1',
    name: 'Pump',
    eun: 'EUN-1',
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
    mockHasEditRole.mockReturnValue(true)
})

describe('PhysicalItemTabContainer', () => {
    it('shows the empty state without a physical item', () => {
        renderWithProviders(<PhysicalItemTabContainer system={makeSystemDetail()} />)
        expect(screen.getByText(/no physical item assigned/i)).toBeInTheDocument()
        expect(screen.queryByTestId('file-manager')).not.toBeInTheDocument()
    })

    it('shows the orders & services of the physical item', () => {
        renderWithProviders(<PhysicalItemTabContainer system={makeSystemDetail({ physicalItem })} />)
        expect(screen.getByTestId('physical-item-orders')).toHaveTextContent('pi-1')
    })

    it('shows the physical item files (FILE_TYPE.ITEM, item uid)', () => {
        renderWithProviders(<PhysicalItemTabContainer system={makeSystemDetail({ physicalItem })} />)
        expect(screen.getByTestId('file-manager')).toBeInTheDocument()
        expect(mockFileManager).toHaveBeenCalledWith(
            expect.objectContaining({ itemType: FILE_TYPE.ITEM, uid: 'pi-1', hasEditRole: true }),
        )
    })

    it('makes the files read-only without the SYSTEM_EDIT role', () => {
        mockHasEditRole.mockReturnValue(false)
        renderWithProviders(<PhysicalItemTabContainer system={makeSystemDetail({ physicalItem })} />)
        expect(mockFileManager).toHaveBeenCalledWith(expect.objectContaining({ hasEditRole: false }))
    })
})

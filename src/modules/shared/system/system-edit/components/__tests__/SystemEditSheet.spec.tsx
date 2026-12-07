import { screen } from '@testing-library/react'

import type { SystemDetailPhysicalItem } from '@/modules/shared/system/system-detail'
import { makeSystemDetail } from '@/testutils/factories/systemDetail'
import { renderWithProviders } from '@/testutils/wrappers/renderWithProviders'

import { SystemEditSheet } from '../SystemEditSheet.comp'

jest.mock('@/components/help/HelpLink.comp', () => ({ HelpLink: () => null }))

jest.mock('@/modules/shared/system/edit-permission', () => ({
    SystemEditRestrictionBanner: () => null,
    useSystemEditPermission: () => ({ status: 'allowed', responsibles: [], refetch: jest.fn() }),
}))

jest.mock('@/modules/shared/system/system-detail', () => {
    const stub = (testId: string) => {
        const Stub = () => <div data-testid={testId} />
        Stub.displayName = testId
        return Stub
    }
    return {
        CataloguePropertiesSection: stub('catalogue-properties'),
        PhysicalItemFields: stub('physical-item-fields'),
        PhysicalItemFilesSection: ({ physicalItemUid }: { physicalItemUid: string }) => (
            <div data-testid="physical-item-files">{physicalItemUid}</div>
        ),
        PhysicalItemOrdersSection: stub('physical-item-orders'),
        SpareRelationsSection: stub('spare-relations'),
        SubsystemsSection: stub('subsystems'),
        SystemBreadcrumbs: stub('breadcrumbs'),
        SystemClassificationFields: stub('classification'),
        SystemDescriptionField: stub('description'),
        SystemHistoryFeed: stub('history'),
        SystemImagePanel: ({ catalogueItemUid }: { catalogueItemUid?: string | null }) => (
            <div data-testid="image-panel">{catalogueItemUid ?? 'none'}</div>
        ),
        SystemPeopleFields: stub('people'),
        SystemTitleField: stub('title'),
        useSystemHistory: () => ({ data: undefined }),
    }
})

const physicalItem: SystemDetailPhysicalItem = {
    uid: 'pi-1',
    name: 'Pump',
    eun: null,
    serialNumber: null,
    notes: null,
    price: null,
    currency: null,
    printEUN: null,
    itemUsage: null,
    conditionStatus: null,
    catalogueItem: {
        uid: 'ci-1',
        name: 'Turbo pump',
        catalogueNumber: null,
        category: null,
        supplier: null,
    },
}

const renderSheet = (system = makeSystemDetail({ physicalItem })) =>
    renderWithProviders(<SystemEditSheet system={system} onSelectSystem={jest.fn()} />)

describe('SystemEditSheet', () => {
    it('offers a physical item files section for a system with a physical item', () => {
        renderSheet()
        expect(screen.getByTestId('system-edit-physical-item-files')).toHaveTextContent(
            /physical item files/i,
        )
    })

    it('has no physical item files section without a physical item', () => {
        renderSheet(makeSystemDetail())
        expect(screen.queryByTestId('system-edit-physical-item-files')).not.toBeInTheDocument()
    })

    it('passes the catalogue item to the image panel for read-only catalogue images', () => {
        renderSheet()
        expect(screen.getByTestId('image-panel')).toHaveTextContent('ci-1')
    })
})

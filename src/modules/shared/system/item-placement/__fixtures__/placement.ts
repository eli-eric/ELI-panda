import { QueryClient } from '@tanstack/react-query'

import { makeSystemDetail } from '@/testutils/factories/systemDetail'

import type {
    DefaultSystems,
    PhysicalItemRow,
    PlacementPlan,
    PlacementSystemRef,
} from '../api/placement.types'

export const DEFAULTS: DefaultSystems = {
    stock: { uid: 'stock', name: 'Stock', systemCode: 'STK' },
    trash: { uid: 'trash', name: 'Trash', systemCode: 'TRS' },
}

export const IN_SYSTEM_USAGE = {
    uid: 'a2aae89a-5cbe-4042-a726-44012b158226',
    name: 'In System Part',
}
export const STOCK_USAGE = { uid: '0c7a063d-2bb6-41ef-b808-a137e1deaaa0', name: 'Stock Item' }
export const SPARE_USAGE = { uid: '25c189d0-0564-43a7-90d9-65b7083bea98', name: 'Spare Part' }
export const GOOD = { uid: 'cond-good', name: 'Good' }
export const DAMAGED = { uid: 'cond-damaged', name: 'Damaged' }

export const systemWithItem = (overrides: Parameters<typeof makeSystemDetail>[0] = {}) =>
    makeSystemDetail({
        uid: 'sys',
        name: 'Pump A',
        systemCode: 'P-A',
        lastUpdateTime: 't-sys',
        parentPath: [{ uid: 'root', name: 'Root' }],
        physicalItem: {
            uid: 'item-a',
            name: 'Pump',
            eun: 'EUN-A',
            serialNumber: null,
            notes: null,
            price: null,
            currency: null,
            printEUN: null,
            itemUsage: IN_SYSTEM_USAGE,
            conditionStatus: GOOD,
            catalogueItem: {
                uid: 'cat',
                name: 'Turbo pump',
                catalogueNumber: 'C-1',
                category: null,
                supplier: null,
            },
        },
        ...overrides,
    })

export const itemRow = (overrides: Partial<PhysicalItemRow> = {}): PhysicalItemRow => ({
    uid: 'item-in',
    eun: 'EUN-IN',
    serialNumber: 'SN-1',
    catalogueItem: { uid: 'cat', name: 'Turbo pump', catalogueNumber: 'C-1' },
    itemUsage: STOCK_USAGE,
    conditionStatus: GOOD,
    isDelivered: true,
    holder: {
        uid: 'holder',
        name: 'Turbo pump EUN-IN',
        systemCode: null,
        parentPath: [{ uid: 'stock', name: 'Stock' }],
    },
    inContainer: 'STOCK',
    ...overrides,
})

export const sysRef = (
    uid: string | null,
    name: string,
    overrides: Partial<PlacementSystemRef> = {},
): PlacementSystemRef => ({
    uid,
    name,
    systemCode: null,
    container: null,
    isNew: uid === null,
    ...overrides,
})

export const plan = (overrides: Partial<PlacementPlan> = {}): PlacementPlan => ({
    dryRun: true,
    operationId: null,
    moves: [
        {
            item: { uid: 'item-a', eun: 'EUN-A', catalogueName: 'Turbo pump' },
            from: sysRef('sys', 'Pump A'),
            to: sysRef(null, 'Turbo pump EUN-A'),
            operation: 'MOVE',
        },
    ],
    createdSystems: [
        {
            system: sysRef(null, 'Turbo pump EUN-A'),
            parent: sysRef('stock', 'Stock', { container: 'STOCK' }),
            systemLevel: 'SUBSYSTEMS_AND_PARTS',
            responsible: null,
            location: null,
            zone: null,
            forItemUid: 'item-a',
        },
    ],
    deletedSystems: [],
    releasedSpareLinks: [],
    itemChanges: [],
    touchedSystems: [
        { ...sysRef('sys', 'Pump A'), outsideResponsibility: false },
        { ...sysRef('stock', 'Stock', { container: 'STOCK' }), outsideResponsibility: false },
    ],
    outsideResponsibility: [],
    ...overrides,
})

export const makeQueryClient = () =>
    new QueryClient({
        defaultOptions: {
            queries: { retry: false, gcTime: Infinity },
            mutations: { retry: false },
        },
    })

/** The rejection shape of queryMutate for an HTTP error with a JSON body. */
export const httpError = (status: number, body: Record<string, unknown>) =>
    Object.assign(new Error(String(body.message ?? `HTTP ${status}`)), {
        isAxiosError: true,
        code: body.code,
        response: { status, data: body },
    })

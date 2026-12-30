import type { PhysicalItemRow } from '../../api/placement.types'
import type { PickedSystem, PlacementContextSystem, PlacementFormValues } from '../../types'
import {
    buildPlacementRequest,
    diffItemFields,
    getSourceSystemUid,
    getTokenSystemUids,
} from '../buildPlacementRequest'

const STOCK_USAGE = { uid: 'u-stock', name: 'Stock Item' }
const IN_SYSTEM = { uid: 'u-in', name: 'In System Part' }
const GOOD = { uid: 'c-good', name: 'Good' }
const DAMAGED = { uid: 'c-dmg', name: 'Damaged' }

const SYSTEM: PlacementContextSystem = {
    uid: 'sys',
    name: 'Pump A',
    systemCode: 'P-A',
    parentPath: [],
    childrenCount: 0,
    lastUpdateTime: 't-sys',
    item: {
        uid: 'item-a',
        eun: 'EUN-A',
        catalogueName: 'Pump',
        itemUsage: IN_SYSTEM,
        conditionStatus: GOOD,
    },
}

const EMPTY_SYSTEM: PlacementContextSystem = { ...SYSTEM, item: null }

const picked = (uid: string, item: PickedSystem['item'] = null): PickedSystem => ({
    uid,
    name: uid,
    systemCode: null,
    systemLevel: null,
    parentPath: [],
    item,
})

const incoming: PhysicalItemRow = {
    uid: 'item-in',
    eun: 'EUN-IN',
    serialNumber: null,
    catalogueItem: { uid: 'cat', name: 'Pump', catalogueNumber: 'C-1' },
    itemUsage: STOCK_USAGE,
    conditionStatus: GOOD,
    isDelivered: true,
    holder: { uid: 'holder', name: 'Stock / Pump', systemCode: null, parentPath: [] },
    inContainer: null,
}

const TOKENS = { sys: 't-sys', dest: 't-dest', holder: 't-holder', other: 't-other' }

const values = (overrides: Partial<PlacementFormValues>): PlacementFormValues => ({
    mode: 'move',
    destinationKind: null,
    destinationSystem: null,
    newSystem: { parent: null, name: '', systemLevel: null, location: null },
    incomingItem: null,
    item: { itemUsage: IN_SYSTEM, conditionStatus: GOOD },
    displacedTo: null,
    displacedSystem: null,
    displacedItem: { itemUsage: null, conditionStatus: null },
    sourceAfter: 'KEEP',
    ...overrides,
})

describe('diffItemFields', () => {
    it('only sends fields that change', () => {
        expect(
            diffItemFields(
                { itemUsage: IN_SYSTEM, conditionStatus: GOOD },
                { itemUsage: STOCK_USAGE, conditionStatus: GOOD },
            ),
        ).toEqual({ itemUsage: { uid: 'u-stock' } })
    })

    it('returns undefined without changes or when a value is cleared', () => {
        expect(
            diffItemFields(
                { itemUsage: IN_SYSTEM, conditionStatus: GOOD },
                { itemUsage: IN_SYSTEM, conditionStatus: null },
            ),
        ).toBeUndefined()
    })
})

describe('buildPlacementRequest — move', () => {
    it('to Stock with the usage preset', () => {
        const { itemUid, request } = buildPlacementRequest(
            values({
                destinationKind: 'STOCK',
                item: { itemUsage: STOCK_USAGE, conditionStatus: GOOD },
            }),
            SYSTEM,
            TOKENS,
        )
        expect(itemUid).toBe('item-a')
        expect(request).toEqual({
            source: { systemUid: 'sys', lastUpdateTime: 't-sys', afterMove: 'KEEP' },
            destination: { container: 'STOCK' },
            item: { itemUsage: { uid: 'u-stock' } },
        })
    })

    it('to an empty existing system, deleting the source', () => {
        const { request } = buildPlacementRequest(
            values({
                destinationKind: 'EXISTING',
                destinationSystem: picked('dest'),
                sourceAfter: 'DELETE',
            }),
            SYSTEM,
            TOKENS,
        )
        expect(request).toEqual({
            source: { systemUid: 'sys', lastUpdateTime: 't-sys', afterMove: 'DELETE' },
            destination: { systemUid: 'dest', lastUpdateTime: 't-dest' },
        })
    })

    it('to a new system under a parent (location optional)', () => {
        const { request } = buildPlacementRequest(
            values({
                destinationKind: 'NEW',
                newSystem: {
                    parent: picked('parent'),
                    name: '  Pump B ',
                    systemLevel: 'SUBSYSTEMS_AND_PARTS',
                    location: { uid: 'loc', name: 'Hall' },
                },
            }),
            SYSTEM,
            TOKENS,
        )
        expect(request.destination).toEqual({
            newSystem: {
                parentUid: 'parent',
                name: 'Pump B',
                systemLevel: 'SUBSYSTEMS_AND_PARTS',
                location: { uid: 'loc' },
            },
        })
    })

    it('into an occupied system with a swap keeps the source', () => {
        const { request } = buildPlacementRequest(
            values({
                destinationKind: 'EXISTING',
                destinationSystem: picked('dest', {
                    uid: 'item-d',
                    eun: 'EUN-D',
                    itemUsage: IN_SYSTEM,
                    conditionStatus: GOOD,
                }),
                displacedTo: 'SWAP',
                displacedItem: { itemUsage: IN_SYSTEM, conditionStatus: GOOD },
                sourceAfter: 'DELETE',
            }),
            SYSTEM,
            TOKENS,
        )
        expect(request.source?.afterMove).toBe('KEEP')
        expect(request.displaced).toEqual({ expectedItemUid: 'item-d', to: 'SWAP' })
    })

    it('displaced item into another system carries its token', () => {
        const { request } = buildPlacementRequest(
            values({
                destinationKind: 'EXISTING',
                destinationSystem: picked('dest', { uid: 'item-d', eun: null }),
                displacedTo: 'SYSTEM',
                displacedSystem: picked('other'),
                displacedItem: { itemUsage: IN_SYSTEM, conditionStatus: null },
            }),
            SYSTEM,
            TOKENS,
        )
        expect(request.displaced).toEqual({
            expectedItemUid: 'item-d',
            to: 'SYSTEM',
            systemUid: 'other',
            lastUpdateTime: 't-other',
            item: { itemUsage: { uid: 'u-in' } },
        })
    })
})

describe('buildPlacementRequest — new system defaults', () => {
    const newSystem = (overrides: Partial<PlacementFormValues['newSystem']>) =>
        buildPlacementRequest(
            values({
                destinationKind: 'NEW',
                newSystem: {
                    parent: picked('parent'),
                    name: '',
                    systemLevel: 'SUBSYSTEMS_AND_PARTS',
                    location: undefined,
                    ...overrides,
                },
            }),
            SYSTEM,
            TOKENS,
        ).request.destination

    it('omits an empty name and an untouched location (API defaults apply)', () => {
        expect(newSystem({ name: '  ' })).toEqual({
            newSystem: { parentUid: 'parent', systemLevel: 'SUBSYSTEMS_AND_PARTS' },
        })
    })

    it('sends null for a location the user cleared', () => {
        expect(newSystem({ location: null })).toEqual({
            newSystem: {
                parentUid: 'parent',
                systemLevel: 'SUBSYSTEMS_AND_PARTS',
                location: null,
            },
        })
    })
})

describe('buildPlacementRequest — replace / add', () => {
    it('replace: incoming item comes in, current item goes to Trash as Damaged', () => {
        const { itemUid, request } = buildPlacementRequest(
            values({
                mode: 'replace',
                incomingItem: incoming,
                item: { itemUsage: IN_SYSTEM, conditionStatus: GOOD },
                displacedTo: 'TRASH',
                displacedItem: { itemUsage: IN_SYSTEM, conditionStatus: DAMAGED },
            }),
            SYSTEM,
            TOKENS,
        )
        expect(itemUid).toBe('item-in')
        expect(request).toEqual({
            source: { systemUid: 'holder', lastUpdateTime: 't-holder', afterMove: 'KEEP' },
            destination: { systemUid: 'sys', lastUpdateTime: 't-sys' },
            item: { itemUsage: { uid: 'u-in' } },
            displaced: {
                expectedItemUid: 'item-a',
                to: 'TRASH',
                item: { conditionStatus: { uid: 'c-dmg' } },
            },
        })
    })

    it('add: no displaced item; source of a container subsystem is never deleted explicitly', () => {
        const { request } = buildPlacementRequest(
            values({
                mode: 'add',
                incomingItem: { ...incoming, inContainer: 'STOCK' },
                item: { itemUsage: STOCK_USAGE, conditionStatus: GOOD },
                sourceAfter: 'DELETE',
            }),
            EMPTY_SYSTEM,
            TOKENS,
        )
        expect(request).toEqual({
            source: { systemUid: 'holder', lastUpdateTime: 't-holder', afterMove: 'KEEP' },
            destination: { systemUid: 'sys', lastUpdateTime: 't-sys' },
        })
    })

    it('an incoming item without a holder has no source', () => {
        const { request } = buildPlacementRequest(
            values({ mode: 'add', incomingItem: { ...incoming, holder: null } }),
            EMPTY_SYSTEM,
            TOKENS,
        )
        expect(request.source).toBeNull()
    })
})

describe('token systems', () => {
    it('move: source + existing destination + displaced system', () => {
        const v = values({
            destinationKind: 'EXISTING',
            destinationSystem: picked('dest', { uid: 'item-d', eun: null }),
            displacedTo: 'SYSTEM',
            displacedSystem: picked('other'),
        })
        expect(getSourceSystemUid(v, SYSTEM)).toBe('sys')
        expect(getTokenSystemUids(v, SYSTEM)).toEqual(['sys', 'dest', 'other'])
    })

    it('replace: incoming holder + this system', () => {
        const v = values({ mode: 'replace', incomingItem: incoming, displacedTo: 'STOCK' })
        expect(getSourceSystemUid(v, SYSTEM)).toBe('holder')
        expect(getTokenSystemUids(v, SYSTEM)).toEqual(['holder', 'sys'])
    })
})

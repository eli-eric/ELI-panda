import type { DefaultSystems, PhysicalItemRow } from '../../api/placement.types'
import type { PickedSystem, PlacementFormValues } from '../../types'
import {
    getDefaultDisplacedTo,
    getDestinationOptions,
    getDisplacedOptions,
    getSourceAfterOptions,
    isOptionsStepValid,
    needsDisplaced,
} from '../placementOptions'

const DEFAULTS: DefaultSystems = {
    stock: { uid: 'stock', name: 'Stock', systemCode: null },
    trash: { uid: 'trash', name: 'Trash', systemCode: null },
}
const NO_TRASH: DefaultSystems = { ...DEFAULTS, trash: null }

const picked = (uid: string, occupied = false): PickedSystem => ({
    uid,
    name: uid,
    systemCode: null,
    systemLevel: null,
    parentPath: [],
    item: occupied ? { uid: `item-${uid}`, eun: 'E-1' } : null,
})

const itemRow = (overrides: Partial<PhysicalItemRow> = {}): PhysicalItemRow => ({
    uid: 'in-1',
    eun: 'EUN-IN',
    serialNumber: null,
    catalogueItem: null,
    itemUsage: null,
    conditionStatus: null,
    isDelivered: true,
    holder: { uid: 'holder', name: 'Holder', systemCode: null, parentPath: [] },
    inContainer: null,
    ...overrides,
})

const values = (overrides: Partial<PlacementFormValues>): PlacementFormValues => ({
    mode: 'move',
    destinationKind: null,
    destinationSystem: null,
    newSystem: { parent: null, name: '', systemLevel: null, location: null },
    incomingItem: null,
    item: { itemUsage: null, conditionStatus: null },
    displacedTo: null,
    displacedSystem: null,
    displacedItem: { itemUsage: null, conditionStatus: null },
    sourceAfter: 'KEEP',
    ...overrides,
})

const reasonOf = <V>(options: { value: V; disabledReason: string | null }[], value: V) =>
    options.find(option => option.value === value)?.disabledReason

describe('getDestinationOptions', () => {
    it('lists existing, new, stock, trash — all enabled when configured', () => {
        const options = getDestinationOptions({ defaults: DEFAULTS, currentContainer: null })
        expect(options.map(o => o.value)).toEqual(['EXISTING', 'NEW', 'STOCK', 'TRASH'])
        expect(options.every(o => o.disabledReason === null)).toBe(true)
    })

    it('disables an unconfigured container', () => {
        const options = getDestinationOptions({ defaults: NO_TRASH, currentContainer: null })
        expect(reasonOf(options, 'TRASH')).toBe('notConfigured')
    })

    it('disables the container the item already sits in', () => {
        const options = getDestinationOptions({ defaults: DEFAULTS, currentContainer: 'STOCK' })
        expect(reasonOf(options, 'STOCK')).toBe('alreadyThere')
        expect(reasonOf(options, 'TRASH')).toBeNull()
    })
})

describe('getDisplacedOptions', () => {
    it('move: swap first', () => {
        const options = getDisplacedOptions({ mode: 'move', defaults: DEFAULTS, incoming: null })
        expect(options.map(o => o.value)).toEqual(['SWAP', 'STOCK', 'TRASH', 'SYSTEM'])
    })

    it('replace: stock first, swap disabled when the new item comes from a container', () => {
        const options = getDisplacedOptions({
            mode: 'replace',
            defaults: DEFAULTS,
            incoming: itemRow({ inContainer: 'STOCK' }),
        })
        expect(options.map(o => o.value)).toEqual(['STOCK', 'TRASH', 'SWAP', 'SYSTEM'])
        expect(reasonOf(options, 'SWAP')).toBe('swapIntoContainer')
    })

    it('default is Stock, falling back to the first enabled option', () => {
        expect(
            getDefaultDisplacedTo(
                getDisplacedOptions({ mode: 'replace', defaults: DEFAULTS, incoming: null }),
            ),
        ).toBe('STOCK')
        expect(
            getDefaultDisplacedTo(
                getDisplacedOptions({
                    mode: 'replace',
                    defaults: { stock: null, trash: null },
                    incoming: itemRow(),
                }),
            ),
        ).toBe('SWAP')
    })

    it('never defaults to Trash: without Stock it is Swap, or nothing', () => {
        const noStock = { ...DEFAULTS, stock: null }
        expect(
            getDefaultDisplacedTo(
                getDisplacedOptions({ mode: 'replace', defaults: noStock, incoming: itemRow() }),
            ),
        ).toBe('SWAP')
        expect(
            getDefaultDisplacedTo(
                getDisplacedOptions({
                    mode: 'replace',
                    defaults: noStock,
                    incoming: itemRow({ inContainer: 'TRASH' }),
                }),
            ),
        ).toBeNull()
        expect(
            getDefaultDisplacedTo(
                getDisplacedOptions({ mode: 'move', defaults: noStock, incoming: null }),
            ),
        ).toBe('SWAP')
    })

    it('replace: swap disabled when the new item has no previous system', () => {
        const options = getDisplacedOptions({
            mode: 'replace',
            defaults: DEFAULTS,
            incoming: itemRow({ holder: null }),
        })
        expect(reasonOf(options, 'SWAP')).toBe('noPreviousSystem')
    })
})

describe('getSourceAfterOptions', () => {
    const base = { childrenCount: 0, inContainer: null, displacedTo: null }

    it('keep and delete both enabled for an empty leaf', () => {
        const options = getSourceAfterOptions(base)
        expect(options.map(o => o.value)).toEqual(['KEEP', 'DELETE'])
        expect(reasonOf(options, 'DELETE')).toBeNull()
    })

    it('delete disabled when the system has children', () => {
        expect(reasonOf(getSourceAfterOptions({ ...base, childrenCount: 2 }), 'DELETE')).toBe(
            'hasChildren',
        )
    })

    it('delete disabled while the children count is unknown', () => {
        expect(reasonOf(getSourceAfterOptions({ ...base, childrenCount: null }), 'DELETE')).toBe(
            'loading',
        )
    })

    it('delete disabled when the displaced item is swapped into it', () => {
        expect(reasonOf(getSourceAfterOptions({ ...base, displacedTo: 'SWAP' }), 'DELETE')).toBe(
            'receivesSwappedItem',
        )
    })

    it('a container subsystem is removed automatically', () => {
        expect(reasonOf(getSourceAfterOptions({ ...base, inContainer: 'STOCK' }), 'DELETE')).toBe(
            'containerSubsystem',
        )
    })
})

describe('needsDisplaced', () => {
    it('replace always pushes the current item out', () => {
        expect(needsDisplaced(values({ mode: 'replace' }))).toBe(true)
    })

    it('move only into an occupied existing system', () => {
        expect(
            needsDisplaced(
                values({ destinationKind: 'EXISTING', destinationSystem: picked('d', true) }),
            ),
        ).toBe(true)
        expect(
            needsDisplaced(values({ destinationKind: 'EXISTING', destinationSystem: picked('d') })),
        ).toBe(false)
        expect(needsDisplaced(values({ destinationKind: 'STOCK' }))).toBe(false)
    })

    it('add never displaces', () => {
        expect(needsDisplaced(values({ mode: 'add' }))).toBe(false)
    })
})

describe('isOptionsStepValid', () => {
    it('move needs a destination', () => {
        expect(isOptionsStepValid(values({}))).toBe(false)
        expect(isOptionsStepValid(values({ destinationKind: 'STOCK' }))).toBe(true)
        expect(isOptionsStepValid(values({ destinationKind: 'EXISTING' }))).toBe(false)
        expect(
            isOptionsStepValid(
                values({ destinationKind: 'EXISTING', destinationSystem: picked('d') }),
            ),
        ).toBe(true)
    })

    it('move to a new system needs parent and level; the name is optional', () => {
        const newSystem = { parent: picked('p'), name: ' ', systemLevel: null, location: null }
        expect(isOptionsStepValid(values({ destinationKind: 'NEW', newSystem }))).toBe(false)
        expect(
            isOptionsStepValid(
                values({
                    destinationKind: 'NEW',
                    newSystem: { ...newSystem, systemLevel: 'SUBSYSTEMS_AND_PARTS' },
                }),
            ),
        ).toBe(true)
        expect(
            isOptionsStepValid(
                values({
                    destinationKind: 'NEW',
                    newSystem: { ...newSystem, name: 'Pump', systemLevel: 'SUBSYSTEMS_AND_PARTS' },
                }),
            ),
        ).toBe(true)
    })

    it('occupied destination needs the displaced target (and its system)', () => {
        const occupied = {
            destinationKind: 'EXISTING' as const,
            destinationSystem: picked('d', true),
        }
        expect(isOptionsStepValid(values(occupied))).toBe(false)
        expect(isOptionsStepValid(values({ ...occupied, displacedTo: 'SYSTEM' }))).toBe(false)
        expect(
            isOptionsStepValid(
                values({ ...occupied, displacedTo: 'SYSTEM', displacedSystem: picked('x') }),
            ),
        ).toBe(true)
        expect(isOptionsStepValid(values({ ...occupied, displacedTo: 'STOCK' }))).toBe(true)
    })

    it('replace / add need an incoming item', () => {
        expect(isOptionsStepValid(values({ mode: 'add' }))).toBe(false)
        expect(isOptionsStepValid(values({ mode: 'add', incomingItem: itemRow() }))).toBe(true)
        expect(isOptionsStepValid(values({ mode: 'replace', incomingItem: itemRow() }))).toBe(false)
        expect(
            isOptionsStepValid(
                values({ mode: 'replace', incomingItem: itemRow(), displacedTo: 'STOCK' }),
            ),
        ).toBe(true)
    })
})

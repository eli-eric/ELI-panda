import {
    getEffectiveHistoryType,
    isItemMoveHistoryEntry,
    parsePlacementChange,
} from '../placementHistory'
import type { ChangeValue, FieldChangeEntry } from '../types'
import { HISTORY_TYPE } from '../types'

const ITEM = { uid: 'i-1', eun: 'EUN-1', catalogueName: 'Turbo pump' } as unknown as ChangeValue
const OTHER = { uid: 's-2', name: 'Vacuum Unit 07', systemCode: 'VU-07' }

const change = (overrides: Partial<FieldChangeEntry> & Record<string, unknown>): FieldChangeEntry =>
    ({
        field: 'physicalItem',
        type: 'codebook',
        oldValue: null,
        newValue: null,
        ...overrides,
    }) as FieldChangeEntry

describe('parsePlacementChange', () => {
    it('moved in: the new value is the item, counterpart is the source', () => {
        expect(parsePlacementChange(change({ newValue: ITEM, counterpart: OTHER }))).toEqual({
            direction: 'IN',
            item: ITEM,
            counterpart: OTHER,
        })
    })

    it('moved out: the old value is the item, counterpart is the destination', () => {
        expect(parsePlacementChange(change({ oldValue: ITEM, counterpart: OTHER }))).toEqual({
            direction: 'OUT',
            item: ITEM,
            counterpart: OTHER,
        })
    })

    it('accepts an explicit direction / item and a counterpart nested in the snapshot', () => {
        expect(
            parsePlacementChange(
                change({
                    direction: 'OUT',
                    item: { uid: 'i-1', eun: 'EUN-1', catalogueName: 'Turbo pump', system: OTHER },
                }),
            ),
        ).toEqual({ direction: 'OUT', item: ITEM, counterpart: OTHER })
    })

    it('reads the API shape: direction + counterpart inside the value', () => {
        const value = {
            uid: 'i-1',
            eun: 'EUN-1',
            catalogueName: 'Turbo pump',
            direction: 'OUT',
            operation: 'DISPLACED',
            counterpart: { ...OTHER, container: 'STOCK' },
        } as unknown as ChangeValue
        expect(parsePlacementChange(change({ type: 'physicalItem', oldValue: value }))).toEqual({
            direction: 'OUT',
            item: ITEM,
            counterpart: { ...OTHER, container: 'STOCK' },
        })
    })

    it('never falls back to the counterpart uid as its name', () => {
        const parsed = parsePlacementChange(
            change({
                newValue: ITEM,
                counterpart: { uid: 's-x', systemCode: 'X-1' } as unknown as typeof OTHER,
            }),
        )
        expect(parsed?.counterpart?.name).toBe('')
    })

    it('ignores other fields and incomplete entries', () => {
        expect(parsePlacementChange(change({ field: 'name', newValue: 'x' }))).toBeNull()
        expect(parsePlacementChange(change({}))).toBeNull()
        expect(parsePlacementChange(change({ newValue: 'not an item' }))).toBeNull()
    })
})

describe('item move entries', () => {
    const placement = { historyType: HISTORY_TYPE.GENERAL, changes: [change({ newValue: ITEM })] }
    const plain = { historyType: HISTORY_TYPE.GENERAL, changes: [] }

    it('placement audits count as item moves (filter + badge)', () => {
        expect(isItemMoveHistoryEntry(placement)).toBe(true)
        expect(getEffectiveHistoryType(placement)).toBe(HISTORY_TYPE.ITEM_MOVE)
        expect(isItemMoveHistoryEntry({ historyType: HISTORY_TYPE.ITEM_MOVE })).toBe(true)
        expect(isItemMoveHistoryEntry(plain)).toBe(false)
        expect(getEffectiveHistoryType(plain)).toBe(HISTORY_TYPE.GENERAL)
    })
})

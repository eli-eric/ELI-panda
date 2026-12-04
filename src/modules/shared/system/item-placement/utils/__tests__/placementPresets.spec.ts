import { ITEM_USAGE_OPTION } from '@/modules/systems/types/constants'

import {
    destinationPresetTarget,
    displacedPresetTarget,
    findDamagedCondition,
    getItemPresets,
} from '../placementPresets'

const GOOD = { uid: 'cond-good', name: 'Good' }
const DAMAGED = { uid: 'cond-damaged', name: 'Damaged' }

describe('getItemPresets', () => {
    it('system target: Stock item becomes In System Part', () => {
        const result = getItemPresets(
            'SYSTEM',
            { itemUsage: ITEM_USAGE_OPTION.STOCK_ITEM, conditionStatus: GOOD },
            DAMAGED,
        )
        expect(result).toEqual({
            itemUsage: ITEM_USAGE_OPTION.IN_SYSTEM_PART,
            conditionStatus: GOOD,
        })
    })

    it('system target: Spare Part becomes In System Part', () => {
        const result = getItemPresets(
            'SYSTEM',
            { itemUsage: ITEM_USAGE_OPTION.SPARE_PART, conditionStatus: null },
            DAMAGED,
        )
        expect(result.itemUsage).toEqual(ITEM_USAGE_OPTION.IN_SYSTEM_PART)
    })

    it('system target: other usage is kept', () => {
        const usage = ITEM_USAGE_OPTION.TEST_AND_MEASURMENT
        const result = getItemPresets(
            'SYSTEM',
            { itemUsage: usage, conditionStatus: GOOD },
            DAMAGED,
        )
        expect(result).toEqual({ itemUsage: usage, conditionStatus: GOOD })
    })

    it('stock target: usage becomes Stock Item, condition kept', () => {
        const result = getItemPresets(
            'STOCK',
            { itemUsage: ITEM_USAGE_OPTION.IN_SYSTEM_PART, conditionStatus: GOOD },
            DAMAGED,
        )
        expect(result).toEqual({ itemUsage: ITEM_USAGE_OPTION.STOCK_ITEM, conditionStatus: GOOD })
    })

    it('trash target: condition becomes Damaged, usage kept', () => {
        const usage = ITEM_USAGE_OPTION.IN_SYSTEM_PART
        const result = getItemPresets('TRASH', { itemUsage: usage, conditionStatus: GOOD }, DAMAGED)
        expect(result).toEqual({ itemUsage: usage, conditionStatus: DAMAGED })
    })

    it('trash target without a known Damaged value keeps the condition', () => {
        const result = getItemPresets('TRASH', { itemUsage: null, conditionStatus: GOOD }, null)
        expect(result.conditionStatus).toEqual(GOOD)
    })
})

describe('preset targets', () => {
    it.each([
        ['EXISTING', 'SYSTEM'],
        ['NEW', 'SYSTEM'],
        ['STOCK', 'STOCK'],
        ['TRASH', 'TRASH'],
    ] as const)('destination %s → %s', (kind, target) => {
        expect(destinationPresetTarget(kind)).toBe(target)
    })

    it.each([
        ['SWAP', 'SYSTEM'],
        ['SYSTEM', 'SYSTEM'],
        ['STOCK', 'STOCK'],
        ['TRASH', 'TRASH'],
    ] as const)('displaced %s → %s', (to, target) => {
        expect(displacedPresetTarget(to)).toBe(target)
    })
})

describe('findDamagedCondition', () => {
    it('matches by code first, then by name', () => {
        expect(findDamagedCondition([GOOD, { uid: 'x', name: 'Broken', code: 'damaged' }])).toEqual(
            { uid: 'x', name: 'Broken', code: 'damaged' },
        )
        expect(findDamagedCondition([GOOD, DAMAGED])).toEqual(DAMAGED)
    })

    it('returns null when there is no such value', () => {
        expect(findDamagedCondition([GOOD])).toBeNull()
        expect(findDamagedCondition(undefined)).toBeNull()
    })
})

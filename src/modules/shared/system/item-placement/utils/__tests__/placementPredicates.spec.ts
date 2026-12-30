import type { DefaultSystems } from '../../api/placement.types'
import {
    getContainerKindOf,
    getContainerUids,
    getEnclosingContainer,
    isContainerConfigured,
    isOccupied,
    isSelfOrDescendant,
    isValidTarget,
} from '../placementPredicates'

const DEFAULTS: DefaultSystems = {
    stock: { uid: 'stock', name: 'Stock', systemCode: null },
    trash: { uid: 'trash', name: 'Trash', systemCode: null },
}

const candidate = (uid: string, ancestors: string[] = [], item = false) => ({
    uid,
    parentPath: ancestors.map(a => ({ uid: a, name: a })),
    item: item ? { uid: `item-${uid}`, eun: null } : null,
})

describe('placement predicates', () => {
    it('isOccupied: a system holding an item', () => {
        expect(isOccupied(candidate('a', [], true))).toBe(true)
        expect(isOccupied(candidate('a'))).toBe(false)
    })

    it('isSelfOrDescendant', () => {
        expect(isSelfOrDescendant(candidate('self'), 'self')).toBe(true)
        expect(isSelfOrDescendant(candidate('child', ['root', 'self']), 'self')).toBe(true)
        expect(isSelfOrDescendant(candidate('other', ['root']), 'self')).toBe(false)
    })

    it('container helpers', () => {
        expect(getContainerUids(DEFAULTS)).toEqual(['stock', 'trash'])
        expect(getContainerUids({ stock: null, trash: null })).toEqual([])
        expect(isContainerConfigured(DEFAULTS, 'STOCK')).toBe(true)
        expect(isContainerConfigured({ ...DEFAULTS, trash: null }, 'TRASH')).toBe(false)
        expect(isContainerConfigured(undefined, 'STOCK')).toBe(false)
        expect(getContainerKindOf('trash', DEFAULTS)).toBe('TRASH')
        expect(getContainerKindOf('x', DEFAULTS)).toBeNull()
    })

    it('getEnclosingContainer: ancestor is a container', () => {
        const inStock = [{ uid: 'stock', name: 'Stock' }]
        const elsewhere = [{ uid: 'root', name: 'Root' }]
        expect(getEnclosingContainer(inStock, DEFAULTS)).toBe('STOCK')
        expect(getEnclosingContainer(elsewhere, DEFAULTS)).toBeNull()
        expect(getEnclosingContainer([], undefined)).toBeNull()
    })

    describe('isValidTarget', () => {
        const rules = { selfUid: 'self', containerUids: ['stock', 'trash'], excludeUids: ['src'] }

        it('rejects self, descendants, containers and excluded systems', () => {
            expect(isValidTarget(candidate('self'), rules)).toBe(false)
            expect(isValidTarget(candidate('c', ['self']), rules)).toBe(false)
            expect(isValidTarget(candidate('stock'), rules)).toBe(false)
            expect(isValidTarget(candidate('src'), rules)).toBe(false)
            expect(isValidTarget(candidate('stock-sub', ['stock']), rules)).toBe(false)
            expect(isValidTarget(candidate('ok', ['root']), rules)).toBe(true)
        })

        it('occupied systems are valid only when allowed', () => {
            expect(isValidTarget(candidate('o', [], true), rules)).toBe(false)
            expect(isValidTarget(candidate('o', [], true), { ...rules, allowOccupied: true })).toBe(
                true,
            )
        })
    })
})

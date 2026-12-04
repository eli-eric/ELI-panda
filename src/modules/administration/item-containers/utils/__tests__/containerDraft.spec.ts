import {
    isContainersDraftChanged,
    isSameSystemForBoth,
    toContainerRef,
    toDefaultSystemsUpdate,
} from '../containerDraft'

const STOCK = { uid: 's', name: 'Stock', systemCode: 'S' }
const TRASH = { uid: 't', name: 'Trash', systemCode: null }

describe('containerDraft', () => {
    it('builds the PUT body from uids only', () => {
        expect(toDefaultSystemsUpdate({ stock: STOCK, trash: null })).toEqual({
            stock: { uid: 's' },
            trash: null,
        })
    })

    it('detects changes against the saved state', () => {
        const saved = { stock: STOCK, trash: TRASH }
        expect(isContainersDraftChanged(saved, { stock: STOCK, trash: TRASH })).toBe(false)
        expect(isContainersDraftChanged(saved, { stock: STOCK, trash: null })).toBe(true)
        expect(isContainersDraftChanged(undefined, { stock: null, trash: null })).toBe(false)
    })

    it('flags the same system picked for both', () => {
        expect(isSameSystemForBoth({ stock: STOCK, trash: STOCK })).toBe(true)
        expect(isSameSystemForBoth({ stock: null, trash: null })).toBe(false)
    })

    it('maps a picked system to a container ref', () => {
        expect(
            toContainerRef({
                uid: 'x',
                name: 'X',
                systemCode: null,
                systemLevel: null,
                parentPath: [],
                item: null,
            }),
        ).toEqual({ uid: 'x', name: 'X', systemCode: null })
    })
})

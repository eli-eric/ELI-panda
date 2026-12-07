import { normalizeKey, normalizePrefix } from '../storage-keys'

describe('normalizeKey', () => {
    it.each([
        ['system/uid/images/id', 'system/uid/images/id'],
        ['/system/uid/images/id', 'system/uid/images/id'],
        ['//system//uid/images/id', 'system/uid/images/id'],
        ['system/uid/images/id/', 'system/uid/images/id'],
    ])('%s -> %s', (key, expected) => {
        expect(normalizeKey(key)).toBe(expected)
    })

    it.each(['', '/', '///'])('rejects the empty key %p', key => {
        expect(() => normalizeKey(key)).toThrow('Invalid storage key')
    })
})

describe('normalizePrefix', () => {
    it.each([
        ['system/uid/image/', 'system/uid/image/'],
        ['/system/uid/image/', 'system/uid/image/'],
        ['/system//uid/image-small/', 'system/uid/image-small/'],
        ['', ''],
    ])('%p -> %p', (prefix, expected) => {
        expect(normalizePrefix(prefix)).toBe(expected)
    })

    it('keeps the trailing slash so `image/` does not match `image-small/`', () => {
        expect(normalizePrefix('/a/image/')).toBe('a/image/')
    })
})

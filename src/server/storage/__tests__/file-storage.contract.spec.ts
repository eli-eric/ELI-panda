/**
 * @jest-environment node
 *
 * The FileStorage contract, run against every backend in allTestBackends(): in-memory
 * always, MinIO and Azure Blob (Azurite) when STORAGE_IT_* is set - see test-backends.ts.
 */
import { createHash } from 'crypto'

import type { FileStorage, PutOptions } from '../file-storage'
import { streamToBuffer } from '../stream-to-buffer'
import { allTestBackends } from '../testing/test-backends'

jest.setTimeout(30_000)

const TEXT: PutOptions = {
    contentType: 'text/plain',
    metadata: { name: encodeURIComponent('Zpráva.txt'), tags: 'a,b%20c' },
}

describe.each(allTestBackends())('FileStorage contract: $name', backend => {
    let storage: FileStorage
    let cleanup: () => Promise<void>

    beforeAll(async () => {
        ;({ storage, cleanup } = await backend.create())
    })
    afterAll(() => cleanup())

    const put = (key: string, content = 'hello', options: PutOptions = TEXT) =>
        storage.put(key, Buffer.from(content), options)

    const read = async (key: string) => {
        const stream = await storage.get(key)
        return stream ? (await streamToBuffer(stream)).toString() : null
    }

    const listKeys = async (prefix: string) =>
        (await storage.list(prefix)).map(object => object.key).sort()

    it('stores content, content type and metadata', async () => {
        await put('basic/doc-1', 'hello')

        const stored = await storage.stat('basic/doc-1')

        expect(stored).toMatchObject({
            key: 'basic/doc-1',
            size: 5,
            contentType: 'text/plain',
            metadata: TEXT.metadata,
        })
        expect(stored?.lastModified).toBeInstanceOf(Date)
        expect(await read('basic/doc-1')).toBe('hello')
    })

    it('reports the MD5 of the content', async () => {
        await put('md5/doc', 'checksum me')

        const stored = await storage.stat('md5/doc')

        expect(stored?.contentMd5).toBe(createHash('md5').update('checksum me').digest('hex'))
    })

    it('treats keys with and without a leading slash as the same object', async () => {
        // The files API stats and deletes `/system/…` but uploads `system/…`.
        await put('slash/uploaded', 'A')
        await put('/slash/legacy', 'B')

        expect(await read('/slash/uploaded')).toBe('A')
        expect(await read('slash/legacy')).toBe('B')
        expect(await storage.stat('//slash//uploaded')).not.toBeNull()
        expect(await listKeys('/slash/')).toEqual(['slash/legacy', 'slash/uploaded'])
    })

    it('returns null for a missing object', async () => {
        expect(await storage.stat('missing/nothing')).toBeNull()
        expect(await storage.get('missing/nothing')).toBeNull()
    })

    it('lists recursively without matching sibling prefixes', async () => {
        await put('tree/uid/image/a')
        await put('tree/uid/image/nested/b')
        await put('tree/uid/image-small/a')

        expect(await listKeys('tree/uid/image/')).toEqual([
            'tree/uid/image/a',
            'tree/uid/image/nested/b',
        ])
        expect(await listKeys('tree/uid/image-small/')).toEqual(['tree/uid/image-small/a'])
        expect(await listKeys('tree/nobody/')).toEqual([])
    })

    it('lists objects with their metadata and content type', async () => {
        await put('listed/doc', 'abc', {
            contentType: 'application/pdf',
            metadata: { name: 'listed.pdf', tags: 'x' },
        })

        const [listed] = await storage.list('listed/')

        expect(listed).toMatchObject({
            key: 'listed/doc',
            size: 3,
            contentType: 'application/pdf',
            metadata: { name: 'listed.pdf', tags: 'x' },
        })
    })

    it('removes objects and tolerates removing a missing one', async () => {
        await put('removed/doc')

        await storage.remove('/removed/doc')
        await storage.remove('removed/never-existed')

        expect(await storage.stat('removed/doc')).toBeNull()
    })

    it('copies content, content type and metadata', async () => {
        await put('copy/source/img', 'pixels', {
            contentType: 'image/png',
            metadata: { name: 'img.png', tags: 't' },
        })

        await storage.copy('copy/source/img', 'copy/target/img')

        expect(await read('copy/target/img')).toBe('pixels')
        expect(await storage.stat('copy/target/img')).toMatchObject({
            contentType: 'image/png',
            metadata: { name: 'img.png', tags: 't' },
        })
    })

    it('replaces metadata, keeping content and content type', async () => {
        await put('meta/doc', 'unchanged')

        await storage.setMetadata('/meta/doc', { name: 'renamed.txt', tags: 'new' })

        expect(await read('meta/doc')).toBe('unchanged')
        expect(await storage.stat('meta/doc')).toMatchObject({
            contentType: 'text/plain',
            metadata: { name: 'renamed.txt', tags: 'new' },
        })
    })

    it('URI-encodes non-ASCII metadata so the files API decodes the original', async () => {
        // Raw names like this were written by the old Go importer.
        await put('legacy/order-file', 'x', {
            contentType: 'application/pdf',
            metadata: { name: 'Faktura č. 1 – Měření.pdf' },
        })

        const stored = await storage.stat('legacy/order-file')

        expect(decodeURIComponent(stored?.metadata.name ?? '')).toBe('Faktura č. 1 – Měření.pdf')
    })

    it('reports that its container exists', async () => {
        expect(await storage.containerExists()).toBe(true)
    })
})

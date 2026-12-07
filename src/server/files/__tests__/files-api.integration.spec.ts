/**
 * @jest-environment node
 *
 * The files API handlers end to end against every storage backend in allTestBackends():
 * in-memory always, MinIO and Azure Blob (Azurite) when STORAGE_IT_* is set. Only the
 * auth token and the Neo4j URL sync are mocked.
 */
import type { NextApiRequest, NextApiResponse } from 'next'
import sharp from 'sharp'
import { Writable } from 'stream'
import { finished } from 'stream/promises'

import type { FileStorage } from '@/server/storage'
import { streamToBuffer } from '@/server/storage/stream-to-buffer'
import { allTestBackends } from '@/server/storage/testing/test-backends'

import copyFiles from '../api/copy-files'
import handler from '../handler'
import { saveUrlsToNode } from '../service/node-service'

const mockStorage: { current?: FileStorage } = {}

jest.mock('@/server/storage', () => ({ getFileStorage: () => mockStorage.current }))
jest.mock('@/server/logger', () => ({
    __esModule: true,
    default: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
    composeDebugMessage: (_req: unknown, message: string) => message,
}))
jest.mock('next-auth/jwt', () => ({ getToken: jest.fn().mockResolvedValue({ sub: 'user-1' }) }))
jest.mock('../service/node-service', () => ({ saveUrlsToNode: jest.fn() }))

jest.setTimeout(30_000)

const TOKEN = { sub: 'user-1' }
const saveUrls = saveUrlsToNode as jest.Mock

/** Enough of NextApiResponse for the handlers, and writable for downloads. */
class MockResponse extends Writable {
    statusCode = 200
    headers: Record<string, unknown> = {}
    body: unknown
    headersSent = false
    private readonly chunks: Buffer[] = []

    status(code: number) {
        this.statusCode = code
        return this
    }
    json(body: unknown) {
        this.body = body
        this.headersSent = true
        return this
    }
    setHeader(name: string, value: unknown) {
        this.headers[name.toLowerCase()] = value
        return this
    }
    override _write(chunk: Buffer, _encoding: string, callback: () => void) {
        this.chunks.push(Buffer.from(chunk))
        callback()
    }
    get content() {
        return Buffer.concat(this.chunks)
    }
}

const asResponse = (res: MockResponse) => res as unknown as NextApiResponse

const callFilesApi = async (method: string, url: string, body?: unknown) => {
    const res = new MockResponse()
    await handler({ method, url, body } as NextApiRequest, asResponse(res))
    return res
}

const download = async (url: string) => {
    const res = await callFilesApi('GET', url)
    if (res.body === undefined) await finished(res)
    return res
}

const dataUrl = (contentType: string, content: Buffer) =>
    `data:${contentType};base64,${content.toString('base64')}`

const jpeg = () =>
    sharp({ create: { width: 300, height: 150, channels: 3, background: '#3366ff' } })
        .jpeg()
        .toBuffer()

describe.each(allTestBackends())('files API on $name', backend => {
    let storage: FileStorage
    let cleanup: () => Promise<void>

    beforeAll(async () => {
        ;({ storage, cleanup } = await backend.create())
        mockStorage.current = storage
    })
    afterAll(() => cleanup())
    beforeEach(() => {
        saveUrls.mockReset()
        saveUrls.mockResolvedValue(undefined)
    })

    it('uploads, lists, downloads, renames and deletes a document', async () => {
        const url = '/api/catalogue/cat-1/files'
        const uploaded = await callFilesApi('POST', url, {
            name: 'Návod k obsluze.pdf',
            payload: dataUrl('application/pdf', Buffer.from('%PDF-1.7 manual')),
            tags: ['manual', 'v2 draft'],
        })
        expect(uploaded.statusCode).toBe(201)
        const { id } = uploaded.body as { id: string }

        const listed = await callFilesApi('GET', url)
        expect(listed.body).toEqual([
            expect.objectContaining({
                id,
                name: 'Návod k obsluze.pdf',
                type: 'application/pdf',
                url: `${url}/${id}`,
                size: 15,
                tags: ['manual', 'v2 draft'],
            }),
        ])

        const file = await download(`${url}/${id}`)
        expect(file.statusCode).toBe(200)
        expect(file.headers['content-type']).toBe('application/pdf')
        expect(file.headers['content-length']).toBe(15)
        expect(file.content.toString()).toBe('%PDF-1.7 manual')

        const renamed = await callFilesApi('PUT', `${url}/${id}`, {
            name: 'Manuál.pdf',
            tags: ['final'],
        })
        expect(renamed.statusCode).toBe(200)
        expect((await callFilesApi('GET', url)).body).toEqual([
            expect.objectContaining({ id, name: 'Manuál.pdf', tags: ['final'] }),
        ])
        expect((await download(`${url}/${id}`)).content.toString()).toBe('%PDF-1.7 manual')

        expect((await callFilesApi('DELETE', `${url}/${id}`)).statusCode).toBe(200)
        expect((await callFilesApi('GET', url)).body).toEqual([])
        expect((await download(`${url}/${id}`)).statusCode).toBe(404)
    })

    it('serves files already in storage under the existing key layout', async () => {
        // As written by the current app (URI-encoded name) and by the old Go importer
        // (raw name). The handlers address them as `/order/<uid>/files/<id>`.
        await storage.put('order/ord-1/files/app-file', Buffer.from('app'), {
            contentType: 'text/plain',
            metadata: { name: encodeURIComponent('Objednávka.txt'), tags: 'eis' },
        })
        await storage.put('order/ord-1/files/importer-file', Buffer.from('importer'), {
            contentType: 'application/pdf',
            metadata: { name: 'Faktura č. 1.pdf' },
        })

        const listed = (await callFilesApi('GET', '/api/order/ord-1/files')).body as {
            id: string
            name: string
        }[]
        expect(
            listed.map(({ id, name }) => ({ id, name })).sort((a, b) => a.id.localeCompare(b.id)),
        ).toEqual([
            { id: 'app-file', name: 'Objednávka.txt' },
            { id: 'importer-file', name: 'Faktura č. 1.pdf' },
        ])

        const file = await download('/api/order/ord-1/files/importer-file')
        expect(file.statusCode).toBe(200)
        expect(file.content.toString()).toBe('importer')
    })

    it('creates a PNG thumbnail for an uploaded image and syncs the node URLs', async () => {
        const uploaded = await callFilesApi('POST', '/api/system/sys-1/images', {
            name: 'front.jpg',
            payload: dataUrl('image/jpeg', await jpeg()),
            tags: [],
        })
        expect(uploaded.statusCode).toBe(201)
        const { id } = uploaded.body as { id: string }

        const thumbnail = await storage.stat(`system/sys-1/image-small/${id}`)
        expect(thumbnail?.contentType).toBe('image/png')
        const thumbnailContent = await storage.get(`system/sys-1/image-small/${id}`)
        const { width } = await sharp(await streamToBuffer(thumbnailContent!)).metadata()
        expect(width).toBe(100)

        expect(saveUrls).toHaveBeenCalledWith(
            'sys-1',
            [`/api/system/sys-1/image-small/${id}`],
            TOKEN,
            'System',
        )
        // The thumbnail URL stored in Neo4j is served by the same API.
        const served = await download(`/api/system/sys-1/image-small/${id}`)
        expect(served.statusCode).toBe(200)
        expect(served.headers['content-type']).toBe('image/png')
    })

    it('deletes an image together with its thumbnail and clears the node URLs', async () => {
        const uploaded = await callFilesApi('POST', '/api/catalogue/cat-2/images', {
            name: 'part.jpg',
            payload: dataUrl('image/jpeg', await jpeg()),
            tags: [],
        })
        const { id } = uploaded.body as { id: string }
        saveUrls.mockClear()

        expect((await callFilesApi('DELETE', `/api/catalogue/cat-2/images/${id}`)).statusCode).toBe(
            200,
        )

        expect(await storage.stat(`catalogue/cat-2/images/${id}`)).toBeNull()
        expect(await storage.stat(`catalogue/cat-2/image-small/${id}`)).toBeNull()
        expect(saveUrls).toHaveBeenCalledWith('cat-2', [], TOKEN, 'CatalogueItem')
    })

    it('copies all files of a system and saves the copied thumbnail URLs', async () => {
        await storage.put('system/src-1/images/img-1', Buffer.from('full'), {
            contentType: 'image/jpeg',
            metadata: { name: 'a.jpg' },
        })
        await storage.put('system/src-1/image-small/img-1', Buffer.from('thumb'), {
            contentType: 'image/png',
            metadata: { name: 'a.jpg' },
        })

        const res = new MockResponse()
        await copyFiles(
            {
                method: 'POST',
                body: { sourceUid: 'src-1', destinationUid: 'dst-1' },
            } as NextApiRequest,
            asResponse(res),
        )

        expect(res.statusCode).toBe(200)
        expect(await storage.stat('system/dst-1/images/img-1')).toMatchObject({
            size: 4,
            contentType: 'image/jpeg',
            metadata: { name: 'a.jpg' },
        })
        expect(await storage.stat('system/dst-1/image-small/img-1')).not.toBeNull()
        expect(saveUrls).toHaveBeenCalledWith(
            'dst-1',
            ['/api/system/dst-1/image-small/img-1'],
            TOKEN,
            'System',
        )
    })
})

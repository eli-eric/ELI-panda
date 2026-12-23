/**
 * @jest-environment node
 */
import type { NextApiRequest, NextApiResponse } from 'next'

import uploadFile from '../api/upload-file'
import { handleMiniImages } from '../service/image-service'

const mockStorage = { put: jest.fn(), stat: jest.fn() }

jest.mock('@/server/storage', () => ({ getFileStorage: () => mockStorage }))

jest.mock('@/server/logger', () => ({
    __esModule: true,
    default: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}))

jest.mock('../service/image-service', () => ({ handleMiniImages: jest.fn() }))

const putObject = mockStorage.put
const statObject = mockStorage.stat
const miniImages = handleMiniImages as jest.Mock

// `/api/system/uid-1/images` -> getPathInfo yields prefix `system/uid-1/images/`,
// which contains `/image` and so triggers thumbnail generation.
const imageUploadRequest = () =>
    ({
        url: '/api/system/uid-1/images',
        body: {
            name: 'photo.png',
            payload: 'data:image/png;base64,aGVsbG8=',
            tags: ['a'],
        },
    }) as NextApiRequest

const mockResponse = () => {
    const res = {
        status: jest.fn(() => res),
        json: jest.fn(() => res),
    }
    return res as unknown as NextApiResponse & { status: jest.Mock; json: jest.Mock }
}

describe('uploadFile', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        putObject.mockResolvedValue(undefined)
        statObject.mockResolvedValue({ size: 5 })
        miniImages.mockResolvedValue(undefined)
    })

    it('stores the file and returns 201', async () => {
        const res = mockResponse()

        await uploadFile(imageUploadRequest(), res)

        expect(putObject).toHaveBeenCalledTimes(1)
        const [key, buffer, options] = putObject.mock.calls[0]
        expect(key).toMatch(/^system\/uid-1\/images\/[0-9a-f-]{36}$/)
        expect(buffer.toString()).toBe('hello')
        expect(options).toEqual({
            contentType: 'image/png',
            metadata: { name: 'photo.png', tags: 'a' },
        })
        expect(res.status).toHaveBeenCalledWith(201)
    })

    it('returns 500 when the node URL sync fails', async () => {
        // An undecodable image is swallowed inside handleMiniImages (covered in
        // image-service.spec.ts); anything that escapes it is a genuine failure.
        miniImages.mockRejectedValue(new Error('graph is unreachable'))
        const res = mockResponse()

        await uploadFile(imageUploadRequest(), res)

        expect(res.status).toHaveBeenCalledWith(500)
    })

    it('returns 500 when storing the file itself fails', async () => {
        putObject.mockRejectedValue(new Error('storage is down'))
        const res = mockResponse()

        await uploadFile(imageUploadRequest(), res)

        expect(res.status).toHaveBeenCalledWith(500)
    })
})

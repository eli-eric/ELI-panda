import { toAzureMetadata } from '../azure-blob-file-storage'
import { mapWithConcurrency } from '../map-with-concurrency'
import { toHeaderSafeMetadata, toHeaderSafeValue } from '../metadata-values'
import { toStoredObject } from '../minio-file-storage'

describe('toHeaderSafeValue', () => {
    it('leaves printable ASCII untouched, including values the files API already encoded', () => {
        expect(toHeaderSafeValue('report.pdf')).toBe('report.pdf')
        expect(toHeaderSafeValue('M%C4%9B%C5%99en%C3%AD.pdf')).toBe('M%C4%9B%C5%99en%C3%AD.pdf')
    })

    it.each([
        'Měření.pdf',
        '100 % Měření.pdf',
        // How a UTF-8 header written by another client can come back from minio-js.
        'MÄ\u009bÅ\u0099enÃ­.pdf',
    ])('encodes %p so decodeURIComponent returns it unchanged', value => {
        const safe = toHeaderSafeValue(value)

        expect(safe).toMatch(/^[\x20-\x7E]*$/)
        expect(decodeURIComponent(safe)).toBe(value)
    })
})

describe('toHeaderSafeMetadata / toAzureMetadata', () => {
    it('drops empty values', () => {
        expect(toHeaderSafeMetadata({ name: 'a', tags: '' })).toEqual({ name: 'a' })
        expect(toAzureMetadata({ name: undefined, tags: undefined })).toEqual({})
    })

    it('only ever produces identifier keys Azure accepts', () => {
        expect(Object.keys(toAzureMetadata({ name: 'Měření', tags: 'a,b' }))).toEqual([
            'name',
            'tags',
        ])
    })
})

describe('MinIO toStoredObject', () => {
    const stat = (etag: string, metaData: Record<string, string> = {}) => ({
        size: 3,
        etag,
        lastModified: new Date('2026-01-01'),
        metaData,
    })

    it('maps minio-js metadata (lowercased, x-amz-meta- stripped)', () => {
        const object = toStoredObject(
            'a/b',
            stat('900150983cd24fb0d6963f7d28e17f72', {
                'content-type': 'image/png',
                name: 'x.png',
                tags: 't',
            }),
        )

        expect(object).toEqual({
            key: 'a/b',
            size: 3,
            lastModified: new Date('2026-01-01'),
            contentType: 'image/png',
            metadata: { name: 'x.png', tags: 't' },
            contentMd5: '900150983cd24fb0d6963f7d28e17f72',
        })
    })

    it('has no MD5 for multipart uploads and a default content type', () => {
        const object = toStoredObject('a/b', stat('9b2cf535f27731c974343645a3985328-3'))

        expect(object.contentMd5).toBeUndefined()
        expect(object.contentType).toBe('application/octet-stream')
    })
})

describe('mapWithConcurrency', () => {
    it('keeps input order and never exceeds the limit', async () => {
        let running = 0
        let peak = 0
        const result = await mapWithConcurrency([30, 10, 20, 5, 15], 2, async (ms, index) => {
            peak = Math.max(peak, ++running)
            await new Promise(resolve => setTimeout(resolve, ms))
            running--
            return index
        })

        expect(result).toEqual([0, 1, 2, 3, 4])
        expect(peak).toBe(2)
    })

    it('rejects when a call rejects', async () => {
        await expect(
            mapWithConcurrency([1, 2], 2, async n => {
                if (n === 2) throw new Error('boom')
                return n
            }),
        ).rejects.toThrow('boom')
    })

    it('handles an empty list', async () => {
        expect(await mapWithConcurrency([], 4, async () => 1)).toEqual([])
    })
})

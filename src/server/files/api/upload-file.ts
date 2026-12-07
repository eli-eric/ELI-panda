import type { NextApiRequest, NextApiResponse } from 'next'

import logger from '@/server/logger'
import { getFileStorage } from '@/server/storage'

import { handleMiniImages } from '../service/image-service'
import { getPathInfo, sanitizeS3Key } from '../utils/path-utils'
import { withErrorHandler } from '../utils/with-error-handler'

async function uploadFile(req: NextApiRequest, res: NextApiResponse) {
    const pathInfo = getPathInfo(req)
    if (!pathInfo) {
        return res.status(400).json({ error: 'Invalid path' })
    }

    const { prefix } = pathInfo
    const sanitizedPrefix = sanitizeS3Key(prefix)

    const { name, payload, tags } = req.body
    const id = crypto.randomUUID()

    const regex = /^data:(.*?);base64,(.*)$/
    const match = payload.match(regex)

    if (!match) {
        logger.error('Invalid payload')
        return res.status(400).json({ error: 'Invalid payload' })
    }

    const mimeType = match[1]
    const buffer = Buffer.from(match[2], 'base64')

    const tagsString = tags?.map((tag: string) => encodeURIComponent(tag)).join(',')

    const objectKey = `${sanitizedPrefix}/${id}`
    const storage = getFileStorage()

    try {
        await storage.put(objectKey, buffer, {
            contentType: mimeType,
            metadata: { name: encodeURIComponent(name), tags: tagsString },
        })

        // Verify the upload was successful
        if (!(await storage.stat(objectKey))) {
            logger.error(`File upload verification failed for ${objectKey}`)
            return res.status(500).json({ error: 'File upload verification failed' })
        }

        const isImage = prefix.includes('/image')
        if (isImage) {
            try {
                // An undecodable image is swallowed inside handleMiniImages so the upload
                // still succeeds; anything that reaches here (listing, node URL sync) is a
                // genuine failure worth a 500.
                await handleMiniImages({ req, id, isDelete: false })
            } catch (e) {
                logger.error(e)
                throw new Error('Error handling mini images')
            }
        }

        logger.info('Successfully saved file')
        res.status(201).json({ id, name, url: `${req.url}/${id}`, type: mimeType, tags })
    } catch (error) {
        logger.error(`Failed to upload file: ${error}`)
        throw new Error(`Failed to upload file: ${error}`)
    }
}

export default withErrorHandler(uploadFile)

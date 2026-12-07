// api/removeFile.ts

import type { NextApiRequest, NextApiResponse } from 'next'

import logger from '@/server/logger'
import { getFileStorage } from '@/server/storage'

import { handleMiniImages } from '../service/image-service'
import { getPathInfo } from '../utils/path-utils'
import { withErrorHandler } from '../utils/with-error-handler'

async function removeFile(req: NextApiRequest, res: NextApiResponse) {
    const pathInfo = getPathInfo(req)
    if (!pathInfo) {
        return res.status(400).json({ error: 'Invalid path' })
    }
    const { fullPath, prefix, shortPrefix, id } = pathInfo
    const storage = getFileStorage()

    try {
        if (!(await storage.stat(fullPath))) {
            logger.warn(`File not found in storage: key="${fullPath}", url="${req.url}"`)
            return res.status(404).json({ error: 'File not found' })
        }

        await storage.remove(fullPath)
        await storage.remove(`${shortPrefix}image-small/${id}`)

        const isImage = prefix.includes('/image')
        if (isImage) {
            await handleMiniImages({ req, id, isDelete: true })
        }

        logger.info('Successfully deleted file')
        res.status(200).json({})
    } catch (error) {
        logger.error(`Failed to delete file: ${error}`)
        res.status(500).json({ error: 'Failed to delete file' })
    }
}

export default withErrorHandler(removeFile)

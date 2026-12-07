import type { NextApiRequest, NextApiResponse } from 'next'

import logger from '@/server/logger'
import { getFileStorage } from '@/server/storage'

import { getPathInfo } from '../utils/path-utils'

async function downloadFile(req: NextApiRequest, res: NextApiResponse) {
    try {
        const pathInfo = getPathInfo(req)
        if (!pathInfo) {
            return res.status(400).json({ error: 'Invalid path' })
        }
        const { fullPath } = pathInfo
        const storage = getFileStorage()

        const object = await storage.stat(fullPath)
        if (!object) {
            logger.warn(`File not found in storage: key="${fullPath}", url="${req.url}"`)
            return res.status(404).json({ error: 'File not found' })
        }

        res.setHeader('Content-Type', object.contentType)
        res.setHeader('Content-Length', object.size)
        res.setHeader('Content-Disposition', `filename=${object.metadata.name}`)

        const fileStream = await storage.get(fullPath)
        if (!fileStream) {
            return res.status(404).json({ error: 'File not found' })
        }

        fileStream.pipe(res).on('error', err => {
            logger.error('Error streaming file:', err)
            if (!res.headersSent) {
                res.status(500).end()
            }
        })
    } catch (err) {
        logger.error('Error downloading file:', err)
        if (!res.headersSent) {
            res.status(500).json({ error: 'Error downloading file' })
        }
    }
}

export default downloadFile

// api/updateFile.ts

import type { NextApiRequest, NextApiResponse } from 'next'

import logger from '@/server/logger'
import { getFileStorage } from '@/server/storage'

import { getPathInfo } from '../utils/path-utils'
import { withErrorHandler } from '../utils/with-error-handler'

async function updateFile(req: NextApiRequest, res: NextApiResponse) {
    const pathInfo = getPathInfo(req)
    if (!pathInfo) {
        return res.status(400).json({ error: 'Invalid path' })
    }
    const { fullPath } = pathInfo
    const { name, tags } = req.body
    const storage = getFileStorage()

    try {
        if (!(await storage.stat(fullPath))) {
            logger.warn(`File not found in storage: key="${fullPath}", url="${req.url}"`)
            return res.status(404).json({ error: 'File not found' })
        }

        await storage.setMetadata(fullPath, {
            name: encodeURIComponent(name),
            tags: tags.map((tag: string) => encodeURIComponent(tag)).join(','),
        })

        logger.info('Successfully updated file')
        res.status(200).json({ name, tags })
    } catch (error) {
        logger.error(`Failed to update file: ${error}`)
        res.status(500).json({ error: 'Failed to update file' })
    }
}

export default withErrorHandler(updateFile)

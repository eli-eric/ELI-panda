// api/listFiles.ts

import type { NextApiRequest, NextApiResponse } from 'next'

import logger from '@/server/logger'
import type { StoredObject } from '@/server/storage'
import { getFileStorage } from '@/server/storage'

import { getPathInfo } from '../utils/path-utils'
import { withErrorHandler } from '../utils/with-error-handler'

const decodeTags = (tags: string | undefined): string[] =>
    tags ? tags.split(',').map(decodeURIComponent) : []

const toFileListItem = (requestUrl: string | undefined) => (object: StoredObject) => {
    const [id] = object.key.split('/').reverse()
    const { name, tags } = object.metadata
    return {
        id,
        name: name ? decodeURIComponent(name) : 'unknown',
        type: object.contentType,
        url: `${requestUrl}/${id}`,
        ts: object.lastModified.getTime(),
        size: object.size,
        tags: decodeTags(tags),
    }
}

async function listFiles(req: NextApiRequest, res: NextApiResponse) {
    const pathInfo = getPathInfo(req)

    if (!pathInfo) {
        return res.status(400).json({ error: 'Invalid path' })
    }

    try {
        const objects = await getFileStorage().list(pathInfo.prefix)

        if (objects.length === 0) {
            logger.info('No files found')
            return res.status(200).json([])
        }

        const result = objects.map(toFileListItem(req.url)).sort((a, b) => b.ts - a.ts)

        logger.info('Successfully listed files')
        res.status(200).json(result)
    } catch (error) {
        logger.error(`Failed to list files: ${error}`)
        res.status(500).json({ error: 'Failed to list files' })
    }
}

export default withErrorHandler(listFiles)

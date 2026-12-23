import { getFileStorage } from '@/server/storage'

/**
 * Mini image (thumbnail) URLs of a system, as stored on the node in Neo4j.
 *
 * @param uid - The UID of the system.
 */
export const getMiniImageUrls = async (uid: string): Promise<string[]> => {
    const thumbnails = await getFileStorage().list(`system/${uid}/image-small/`)
    return thumbnails.map(object => '/api/' + object.key)
}

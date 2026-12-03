/**
 * @jest-environment node
 */
import { listHelpDocs } from '@/modules/help/server/helpDocs'
import { slugToHref } from '@/modules/help/utils/helpPaths'

import { HELP_TOPICS } from '../helpTopics'

describe('HELP_TOPICS', () => {
    const existingHrefs = listHelpDocs().map(doc => slugToHref(doc.slug))

    it.each(Object.entries(HELP_TOPICS))(
        'topic %s points to an existing docs/user-guide page (%s)',
        (_topic, href) => {
            expect(existingHrefs).toContain(href)
        },
    )

    it('sends order detail to the creating/editing workflow', () => {
        expect(HELP_TOPICS.orderDetail).toBe('/help/orders/workflows/creating-and-editing-orders')
    })
})

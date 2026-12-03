import { getCatalogueExplorerItemPath } from '@/modules/catalogueExplorer/utils/catalogueLinks'
import { PATH } from '@/types/constants/paths'

import { RECENT_VISIT_TYPES } from '../../types'
import { getOrderDetailPath, getRecentVisitPath } from '../recentVisitLinks'

describe('deep-link builders', () => {
    it('opens a catalogue item detail in the catalogue explorer', () => {
        expect(getCatalogueExplorerItemPath('item-1')).toBe(
            `${PATH.CATALOGUE_EXPLORER}?item=item-1&tab=detail`,
        )
    })

    it('opens an order detail page', () => {
        expect(getOrderDetailPath('order-1')).toBe(`${PATH.ORDER}/order-1`)
    })

    it('encodes uids', () => {
        expect(getOrderDetailPath('a/b c')).toBe(`${PATH.ORDER}/a%2Fb%20c`)
        expect(getCatalogueExplorerItemPath('a&b')).toBe(
            `${PATH.CATALOGUE_EXPLORER}?item=a%26b&tab=detail`,
        )
    })

    it('maps each visit type to its detail link', () => {
        expect(getRecentVisitPath(RECENT_VISIT_TYPES.SYSTEM, 's-1')).toBe(
            `${PATH.SYSTEMS_EXPLORER}?leaf=s-1`,
        )
        expect(getRecentVisitPath(RECENT_VISIT_TYPES.ORDER, 'o-1')).toBe(`${PATH.ORDER}/o-1`)
        expect(getRecentVisitPath(RECENT_VISIT_TYPES.CATALOGUE_ITEM, 'c-1')).toBe(
            `${PATH.CATALOGUE_EXPLORER}?item=c-1&tab=detail`,
        )
    })
})

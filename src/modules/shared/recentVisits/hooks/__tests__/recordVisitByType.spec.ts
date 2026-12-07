import { renderHook } from '@testing-library/react'
import { useSession } from 'next-auth/react'

import { useRecentVisitsStore } from '../../store/useRecentVisitsStore'
import {
    useRecordCatalogueItemVisit,
    useRecordOrderVisit,
    useRecordSystemVisit,
} from '../recordVisitByType'

jest.mock('next-auth/react', () => ({ useSession: jest.fn() }))

const visits = () => useRecentVisitsStore.getState().getVisits('u-1')

describe('per-type visit recording', () => {
    beforeEach(() => {
        localStorage.clear()
        useRecentVisitsStore.setState({ visitsByUser: {} })
        ;(useSession as jest.Mock).mockReturnValue({ data: { user: { uid: 'u-1' } } })
    })

    it('records a loaded system with its system code', () => {
        renderHook(() =>
            useRecordSystemVisit({ uid: 's-1', name: 'Laser', systemCode: 'L-01' }, true),
        )
        expect(visits().system).toEqual([
            expect.objectContaining({ uid: 's-1', name: 'Laser', code: 'L-01' }),
        ])
    })

    it('skips a system that is only a navigation placeholder', () => {
        renderHook(() => useRecordSystemVisit({ uid: 's-1', name: 'Laser' }, false))
        expect(visits().system).toEqual([])
    })

    it('records a system without a code', () => {
        renderHook(() => useRecordSystemVisit({ uid: 's-1', name: 'Laser', systemCode: null }, true))
        expect(visits().system[0]).not.toHaveProperty('code')
    })

    it('records an order with its order number', () => {
        renderHook(() => useRecordOrderVisit({ uid: 'o-1', name: 'Mirrors', orderNumber: 'PO-7' }))
        expect(visits().order).toEqual([
            expect.objectContaining({ uid: 'o-1', name: 'Mirrors', code: 'PO-7' }),
        ])
    })

    it('records a catalogue item with its catalogue number', () => {
        renderHook(() =>
            useRecordCatalogueItemVisit({ uid: 'c-1', name: 'Lens', catalogueNumber: 'CAT-1' }),
        )
        expect(visits().catalogueItem).toEqual([
            expect.objectContaining({ uid: 'c-1', name: 'Lens', code: 'CAT-1' }),
        ])
    })

    it('does nothing until the entity is loaded', () => {
        renderHook(() => {
            useRecordOrderVisit(undefined)
            useRecordCatalogueItemVisit(null)
            useRecordSystemVisit(null, true)
        })
        expect(visits()).toEqual({ system: [], order: [], catalogueItem: [] })
    })
})

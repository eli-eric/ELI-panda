import { screen } from '@testing-library/react'

import { renderWithProviders } from '@/testutils/wrappers/renderWithProviders'

import { makeQueryClient } from '../../__fixtures__/placement'
import { ItemFieldsSection } from '../steps/ItemFieldsSection.comp'

jest.mock('@/utils/fetcher', () => ({
    queryFetcher: () => async () => ({
        metadata: {},
        data: [
            { uid: 'u-stock', name: 'Stock Item' },
            { uid: 'c-good', name: 'Good' },
        ],
    }),
    queryMutate: jest.fn(),
}))

describe('ItemFieldsSection', () => {
    it('shows "Unchanged" for a value that is not known, never a blank field', async () => {
        renderWithProviders(<ItemFieldsSection name="displacedItem" title="Displaced item" />, {
            queryClient: makeQueryClient(),
            withForm: true,
            formProps: {
                defaultValues: {
                    displacedItem: {
                        itemUsage: { uid: 'u-stock', name: 'Stock Item' },
                        conditionStatus: null,
                    },
                },
            },
        })
        expect(await screen.findByText('Stock Item')).toBeInTheDocument()
        expect(screen.getAllByText('Unchanged')).toHaveLength(1)
    })
})

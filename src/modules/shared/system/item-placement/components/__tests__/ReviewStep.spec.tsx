import { fireEvent, screen } from '@testing-library/react'

import { renderWithProviders } from '@/testutils/wrappers/renderWithProviders'

import { plan, sysRef } from '../../__fixtures__/placement'
import { ReviewStep } from '../steps/ReviewStep.comp'

let mockTeamResponsibility = true
jest.mock('@/config/featureFlags', () => ({
    isFeatureEnabled: (flag: string) =>
        flag === 'enableTeamResponsibility' ? mockTeamResponsibility : true,
}))

const ITEM = { uid: 'item-in', eun: 'EUN-IN', catalogueName: 'Turbo pump' }

const replacePlan = plan({
    moves: [
        {
            item: ITEM,
            from: sysRef('spare', 'Spare pump'),
            to: sysRef('sys', 'Pump A'),
            operation: 'MOVE',
        },
        {
            item: { uid: 'item-a', eun: 'EUN-A', catalogueName: 'Turbo pump' },
            from: sysRef('sys', 'Pump A'),
            to: sysRef(null, 'Turbo pump EUN-A'),
            operation: 'DISPLACED',
        },
    ],
    deletedSystems: [
        { system: sysRef('old-sub', 'Turbo pump EUN-IN'), reason: 'CONTAINER_EMPTIED' },
        { system: sysRef('spare', 'Spare pump'), reason: 'AFTER_MOVE' },
    ],
    releasedSpareLinks: [
        { spareSystem: sysRef('spare', 'Spare pump'), coveredSystem: sysRef('sys', 'Pump A') },
    ],
    itemChanges: [
        {
            item: ITEM,
            changes: [
                {
                    field: 'itemUsage',
                    type: 'codebook',
                    oldValue: { uid: 'u-spare', name: 'Spare Part' },
                    newValue: { uid: 'u-in', name: 'In System Part' },
                },
            ],
        },
    ],
})

describe('ReviewStep', () => {
    const outsidePlan = { ...replacePlan, outsideResponsibility: [sysRef('sys', 'Pump A')] }
    const renderOutside = () =>
        renderWithProviders(
            <ReviewStep
                mode="replace"
                plan={outsidePlan}
                isSubmitting={false}
                onBack={jest.fn()}
                onConfirm={jest.fn()}
            />,
        )

    it('warns about systems outside responsibility while team responsibility is on', () => {
        mockTeamResponsibility = true
        renderOutside()
        expect(screen.getByTestId('review-outside')).toHaveTextContent('Pump A')
    })

    it('hides the soft-lock warning when team responsibility is off (no confirm either)', () => {
        mockTeamResponsibility = false
        renderOutside()
        expect(screen.queryByTestId('review-outside')).not.toBeInTheDocument()
        mockTeamResponsibility = true
    })

    it('renders the dryRun plan', () => {
        renderWithProviders(
            <ReviewStep
                mode="replace"
                plan={replacePlan}
                isSubmitting={false}
                onBack={jest.fn()}
                onConfirm={jest.fn()}
            />,
        )
        expect(screen.getByTestId('review-moves')).toHaveTextContent('EUN-IN: Spare pump → Pump A')
        expect(screen.getByTestId('review-moves')).toHaveTextContent(
            'EUN-A: Pump A → Turbo pump EUN-A',
        )
        expect(screen.getByTestId('review-created')).toHaveTextContent(
            'Turbo pump EUN-A (under Stock)',
        )
        expect(screen.getByTestId('review-deleted')).toHaveTextContent('removed automatically')
        expect(screen.getByTestId('review-deleted')).toHaveTextContent('Spare pump')
        expect(screen.getByTestId('review-released')).toHaveTextContent(
            'Spare pump is no longer a spare for Pump A',
        )
        expect(screen.getByTestId('review-fields')).toHaveTextContent(
            'EUN-IN: Usage Spare Part → In System Part',
        )
        expect(screen.queryByTestId('review-outside')).not.toBeInTheDocument()
    })

    it('Confirm uses the mode label and is disabled without a plan', () => {
        const onConfirm = jest.fn()
        const { rerender } = renderWithProviders(
            <ReviewStep
                mode="replace"
                plan={null}
                isSubmitting={false}
                onBack={jest.fn()}
                onConfirm={onConfirm}
            />,
        )
        expect(screen.getByTestId('placement-confirm')).toBeDisabled()
        rerender(
            <ReviewStep
                mode="replace"
                plan={replacePlan}
                isSubmitting={false}
                onBack={jest.fn()}
                onConfirm={onConfirm}
            />,
        )
        fireEvent.click(screen.getByRole('button', { name: 'Replace' }))
        expect(onConfirm).toHaveBeenCalled()
    })
})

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
            from: sysRef('spare', 'Spare pump', { systemCode: 'SP-01' }),
            to: sysRef('sys', 'Pump A', { systemCode: 'PA-01' }),
            operation: 'MOVE',
        },
        {
            item: { uid: 'item-a', eun: 'EUN-A', catalogueName: 'Turbo pump' },
            from: sysRef('sys', 'Pump A', { systemCode: 'PA-01' }),
            to: sysRef(null, 'Turbo pump EUN-A'),
            operation: 'DISPLACED',
        },
    ],
    deletedSystems: [
        { system: sysRef('old-sub', 'Turbo pump EUN-IN'), reason: 'CONTAINER_EMPTIED' },
        { system: sysRef('spare', 'Spare pump', { systemCode: 'SP-01' }), reason: 'AFTER_MOVE' },
    ],
    releasedSpareLinks: [
        {
            spareSystem: sysRef('spare', 'Spare pump', { systemCode: 'SP-01' }),
            coveredSystem: sysRef('sys', 'Pump A', { systemCode: 'PA-01' }),
        },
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

    it('renders the dryRun plan grouped per item, with readable item and system labels', () => {
        renderWithProviders(
            <ReviewStep
                mode="replace"
                plan={replacePlan}
                isSubmitting={false}
                onBack={jest.fn()}
                onConfirm={jest.fn()}
            />,
        )
        const incoming = screen.getByTestId('review-item-item-in')
        expect(incoming).toHaveTextContent('Turbo pump · EUN EUN-IN')
        expect(incoming).toHaveTextContent('Spare pump (SP-01) → Pump A (PA-01)')
        expect(incoming).toHaveTextContent('Usage: Spare Part → In System Part')

        const displaced = screen.getByTestId('review-item-item-a')
        expect(displaced).toHaveTextContent('Turbo pump · EUN EUN-A')
        expect(displaced).toHaveTextContent('Pump A (PA-01) → Turbo pump EUN-A')

        expect(screen.getByTestId('review-created')).toHaveTextContent(
            'Turbo pump EUN-A (under Stock)',
        )
        expect(screen.getByTestId('review-deleted')).toHaveTextContent('removed automatically')
        expect(screen.getByTestId('review-deleted')).toHaveTextContent('Spare pump (SP-01)')
        expect(screen.getByTestId('review-released')).toHaveTextContent(
            'Spare pump (SP-01) is no longer a spare for Pump A (PA-01)',
        )
        expect(screen.queryByTestId('review-outside')).not.toBeInTheDocument()
    })

    it('labels an item without EUN / catalogue by its name and serial number', () => {
        const legacy = {
            uid: 'i-legacy',
            eun: null,
            catalogueName: null,
            name: 'Low cabinet shelf',
            serialNumber: 'SN80',
        }
        renderWithProviders(
            <ReviewStep
                mode="move"
                plan={plan({
                    moves: [{ item: legacy, from: null, to: sysRef('sys', 'Pump A'), operation: 'MOVE' }],
                    createdSystems: [],
                })}
                isSubmitting={false}
                onBack={jest.fn()}
                onConfirm={jest.fn()}
            />,
        )
        expect(screen.getByTestId('review-item-i-legacy')).toHaveTextContent(
            'Low cabinet shelf · S/N SN80',
        )
    })

    it('never shows an item uid — items without EUN read "no EUN"', () => {
        const noEun = { uid: '004dedff-d07f-4dd6-9fa4-2f9a5ff8e81e', eun: null, catalogueName: null }
        renderWithProviders(
            <ReviewStep
                mode="replace"
                plan={plan({
                    moves: [{ item: noEun, from: null, to: sysRef('sys', 'Pump A'), operation: 'MOVE' }],
                    createdSystems: [],
                    itemChanges: [
                        {
                            item: noEun,
                            changes: [
                                {
                                    field: 'conditionStatus',
                                    type: 'codebook',
                                    oldValue: null,
                                    newValue: { uid: 'c-good', name: 'Used and good' },
                                },
                            ],
                        },
                    ],
                })}
                isSubmitting={false}
                onBack={jest.fn()}
                onConfirm={jest.fn()}
            />,
        )
        const row = screen.getByTestId(`review-item-${noEun.uid}`)
        expect(row).toHaveTextContent('Item · no EUN')
        expect(row).toHaveTextContent('Condition: (empty) → Used and good')
        expect(screen.getByTestId('placement-review-step')).not.toHaveTextContent(noEun.uid)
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

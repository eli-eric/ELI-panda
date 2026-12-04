import { fireEvent, screen, waitFor } from '@testing-library/react'
import { toast } from 'sonner'

import { useSystemEditConfirmationStore } from '@/modules/shared/system/edit-permission'
import { confirmWithWarningModal } from '@/store/useWarningModalStore'
import { makeSystemDetail } from '@/testutils/factories/systemDetail'
import { renderWithProviders } from '@/testutils/wrappers/renderWithProviders'

import {
    DAMAGED,
    DEFAULTS,
    GOOD,
    httpError,
    IN_SYSTEM_USAGE,
    itemRow,
    makeQueryClient,
    plan,
    STOCK_USAGE,
    sysRef,
    systemWithItem,
} from '../../__fixtures__/placement'
import type { PlacementDialogProps } from '../PlacementDialog.cont'
import { PlacementDialogContainer } from '../PlacementDialog.cont'

const mockFetch = jest.fn()
const mockMutate = jest.fn()

jest.mock('@/utils/fetcher', () => ({
    queryFetcher:
        (endpoint: string) =>
        ({ queryKey }: { queryKey: unknown[] }) =>
            mockFetch(endpoint, queryKey[1]),
    queryMutate: (endpoint: string, method: string, options: unknown) => async (body: unknown) => ({
        data: await mockMutate(endpoint, method, options, body),
    }),
}))
jest.mock('@/store/useWarningModalStore', () => ({ confirmWithWarningModal: jest.fn() }))
jest.mock('sonner', () => ({ toast: { promise: jest.fn(), error: jest.fn() } }))
jest.mock('@/config/featureFlags', () => ({ isFeatureEnabled: () => true }))

const mockConfirmModal = confirmWithWarningModal as jest.Mock

const details: Record<string, ReturnType<typeof makeSystemDetail>> = {}
let defaults = DEFAULTS

const setupApi = () => {
    mockFetch.mockImplementation(async (endpoint: string, params: { uid?: string }) => {
        switch (endpoint) {
            case 'systemDetail':
                return details[params.uid ?? '']
            case 'facilityDefaultSystems':
                return defaults
            case 'codebook':
                return {
                    metadata: {},
                    data: [GOOD, { uid: 'cond-small', name: 'Small damage' }, DAMAGED],
                }
            case 'physicalItems':
                return { data: [], totalCount: 0 }
            default:
                return { data: [], totalCount: 0 }
        }
    })
}

const placementCalls = () =>
    mockMutate.mock.calls.filter(([endpoint]) => endpoint === 'physicalItemPlacement')

const renderDialog = (props: Partial<PlacementDialogProps> = {}) => {
    const onSuccess = jest.fn()
    renderWithProviders(
        <PlacementDialogContainer mode="move" systemUid="sys" onSuccess={onSuccess} {...props} />,
        { queryClient: makeQueryClient() },
    )
    return { onSuccess }
}

const clickNext = () => fireEvent.click(screen.getByRole('button', { name: 'Next' }))

beforeEach(() => {
    jest.clearAllMocks()
    useSystemEditConfirmationStore.getState().reset()
    defaults = DEFAULTS
    details.sys = systemWithItem()
    details.holder = makeSystemDetail({ uid: 'holder', name: 'Holder', lastUpdateTime: 't-holder' })
    setupApi()
    mockConfirmModal.mockResolvedValue(true)
    mockMutate.mockResolvedValue(plan())
})

describe('PlacementDialog — move', () => {
    it('moves the item to Stock: dryRun review, then the real write', async () => {
        const { onSuccess } = renderDialog()
        fireEvent.click(await screen.findByTestId('placement-destination-STOCK'))
        clickNext()

        expect(await screen.findByTestId('placement-review-step')).toBeInTheDocument()
        expect(placementCalls()[0]).toEqual([
            'physicalItemPlacement',
            'post',
            { uid: 'item-a', query: { dryRun: true } },
            {
                source: { systemUid: 'sys', lastUpdateTime: 't-sys', afterMove: 'KEEP' },
                destination: { container: 'STOCK' },
                item: { itemUsage: { uid: STOCK_USAGE.uid } },
            },
        ])
        expect(screen.getByTestId('review-moves')).toHaveTextContent('EUN-A')
        expect(screen.getByTestId('review-moves')).toHaveTextContent('Pump A → Turbo pump EUN-A')
        expect(screen.getByTestId('review-created')).toHaveTextContent('under Stock')

        mockMutate.mockResolvedValueOnce(plan({ dryRun: false }))
        fireEvent.click(screen.getByTestId('placement-confirm'))

        await waitFor(() => expect(onSuccess).toHaveBeenCalled())
        expect(placementCalls()[1][2]).toEqual({ uid: 'item-a', query: null })
        expect(toast.promise).toHaveBeenCalledTimes(1)
        expect(mockConfirmModal).not.toHaveBeenCalled()
    })

    it('keeps Next disabled until a destination is chosen', async () => {
        renderDialog()
        await screen.findByTestId('placement-options-step')
        expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
    })

    it('disables an unconfigured container with a hint', async () => {
        defaults = { ...DEFAULTS, trash: null }
        renderDialog()
        expect(await screen.findByTestId('placement-destination-TRASH')).toBeDisabled()
        expect(screen.getByTestId('placement-destination-TRASH-reason')).toHaveTextContent(
            /not configured/i,
        )
    })

    it('disables deleting the source while it has subsystems', async () => {
        details.sys = systemWithItem({
            statistics: { ...makeSystemDetail().statistics, directSubsystemsCount: 2 },
        })
        renderDialog()
        expect(await screen.findByTestId('placement-source-after-DELETE')).toBeDisabled()
        expect(screen.getByTestId('placement-source-after-DELETE-reason')).toHaveTextContent(
            /subsystems/i,
        )
    })

    it('new system: location pre-filled from the parent, empty name left to the API', async () => {
        mockFetch.mockImplementation(async (endpoint: string, params: { uid?: string }) => {
            if (endpoint === 'systemsList') {
                return {
                    data: [
                        {
                            uid: 'parent',
                            name: 'Vacuum line',
                            systemLevel: 'KEY_SYSTEMS',
                            parentPath: [],
                            location: { uid: 'loc-a', name: 'Hall A' },
                        },
                    ],
                    totalCount: 1,
                }
            }
            if (endpoint === 'systemDetail') return details[params.uid ?? '']
            if (endpoint === 'facilityDefaultSystems') return defaults
            return { metadata: {}, data: [GOOD, DAMAGED] }
        })
        renderDialog()
        fireEvent.click(await screen.findByTestId('placement-destination-NEW'))
        fireEvent.change(screen.getByTestId('placement-new-parent-picker-search'), {
            target: { value: 'vac' },
        })
        fireEvent.click(await screen.findByTestId('placement-new-parent-picker-option-parent'))
        expect(screen.getByLabelText(/^Name/)).toHaveValue('Turbo pump')
        expect(screen.getByText('Hall A')).toBeInTheDocument()

        fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: '' } })
        await waitFor(() => expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled())
        clickNext()
        await screen.findByTestId('placement-review-step')
        expect(placementCalls()[0][3].destination).toEqual({
            newSystem: {
                parentUid: 'parent',
                systemLevel: 'KEY_SYSTEMS',
                location: { uid: 'loc-a' },
            },
        })
    })

    it('pre-fills condition Damaged for Trash (editable preset)', async () => {
        renderDialog()
        fireEvent.click(await screen.findByTestId('placement-destination-TRASH'))
        clickNext()
        await screen.findByTestId('placement-review-step')
        expect(placementCalls()[0][3]).toMatchObject({
            destination: { container: 'TRASH' },
            item: { conditionStatus: { uid: DAMAGED.uid } },
        })
    })
})

describe('PlacementDialog — 409 and soft lock', () => {
    const reachReview = async () => {
        fireEvent.click(await screen.findByTestId('placement-destination-STOCK'))
        clickNext()
        await screen.findByTestId('placement-review-step')
    }

    it('on 409 shows the message, refreshes the plan and stays on Review', async () => {
        const { onSuccess } = renderDialog()
        await reachReview()
        const detailCallsBefore = mockFetch.mock.calls.filter(([e]) => e === 'systemDetail').length

        mockMutate.mockRejectedValueOnce(
            httpError(409, { code: 'STALE', message: 'Pump A changed meanwhile' }),
        )
        fireEvent.click(screen.getByTestId('placement-confirm'))

        await waitFor(() => expect(placementCalls()).toHaveLength(3))
        expect(placementCalls()[2][2]).toEqual({ uid: 'item-a', query: { dryRun: true } })
        // tokens were re-read from the server, not from the stale cache
        expect(mockFetch.mock.calls.filter(([e]) => e === 'systemDetail').length).toBeGreaterThan(
            detailCallsBefore,
        )
        const errorRenderer = (toast.promise as jest.Mock).mock.calls[0][1].error
        expect(
            errorRenderer(httpError(409, { code: 'STALE', message: 'Pump A changed meanwhile' })),
        ).toMatch(/Pump A changed meanwhile/)
        expect(screen.getByTestId('placement-review-step')).toBeInTheDocument()
        expect(onSuccess).not.toHaveBeenCalled()
    })

    it('a 409 on the preview is retried once with freshly fetched tokens', async () => {
        const { onSuccess } = renderDialog()
        fireEvent.click(await screen.findByTestId('placement-destination-STOCK'))
        const detailCalls = () => mockFetch.mock.calls.filter(([e]) => e === 'systemDetail').length
        const before = detailCalls()
        mockMutate.mockRejectedValueOnce(
            httpError(409, { code: 'STALE', message: 'Pump A changed meanwhile' }),
        )
        clickNext()
        expect(await screen.findByTestId('placement-review-step')).toBeInTheDocument()
        expect(placementCalls()).toHaveLength(2)
        // tokens are never taken from a possibly stale cache: one fetch per attempt
        expect(detailCalls()).toBeGreaterThanOrEqual(before + 2)
        expect(onSuccess).not.toHaveBeenCalled()
    })

    it('a repeated 409 on the preview keeps the user on Options with the message', async () => {
        mockMutate.mockRejectedValueOnce(
            httpError(409, { code: 'ITEM_MOVED', message: 'The item was moved meanwhile' }),
        )
        mockMutate.mockRejectedValueOnce(
            httpError(409, { code: 'ITEM_MOVED', message: 'The item was moved meanwhile' }),
        )
        renderDialog()
        fireEvent.click(await screen.findByTestId('placement-destination-STOCK'))
        clickNext()
        expect(await screen.findByText('The item was moved meanwhile')).toBeInTheDocument()
        expect(screen.getByTestId('placement-options-step')).toBeInTheDocument()
    })

    it('asks ONE confirm listing every system outside responsibility', async () => {
        mockMutate.mockResolvedValue(
            plan({
                outsideResponsibility: [sysRef('sys', 'Pump A'), sysRef('stock', 'Stock')],
            }),
        )
        mockConfirmModal.mockResolvedValueOnce(false)
        const { onSuccess } = renderDialog()
        await reachReview()
        expect(screen.getByTestId('review-outside')).toHaveTextContent('Pump A, Stock')

        fireEvent.click(screen.getByTestId('placement-confirm'))
        await waitFor(() => expect(mockConfirmModal).toHaveBeenCalledTimes(1))
        expect(mockConfirmModal.mock.calls[0][0]).toMatch(/Pump A, Stock/)
        expect(placementCalls()).toHaveLength(1)
        expect(onSuccess).not.toHaveBeenCalled()

        fireEvent.click(screen.getByTestId('placement-confirm'))
        await waitFor(() => expect(onSuccess).toHaveBeenCalled())
        expect(mockConfirmModal).toHaveBeenCalledTimes(2)
        expect(useSystemEditConfirmationStore.getState().isConfirmed('stock')).toBe(true)
    })
})

describe('PlacementDialog — replace', () => {
    it('replaces with a pre-selected spare: current item goes to Stock by default', async () => {
        const spare = itemRow({
            itemUsage: { uid: '25c189d0-0564-43a7-90d9-65b7083bea98', name: 'Spare Part' },
            inContainer: null,
            holder: { uid: 'holder', name: 'Holder', systemCode: null, parentPath: [] },
        })
        renderDialog({ mode: 'replace', preselectedItem: spare })
        expect(await screen.findByTestId('item-picker-selected')).toHaveTextContent('EUN-IN')
        expect(screen.getByTestId('placement-displaced-STOCK')).toHaveAttribute(
            'data-state',
            'checked',
        )
        await waitFor(() => expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled())
        clickNext()
        await screen.findByTestId('placement-review-step')
        expect(placementCalls()[0]).toEqual([
            'physicalItemPlacement',
            'post',
            { uid: 'item-in', query: { dryRun: true } },
            {
                source: { systemUid: 'holder', lastUpdateTime: 't-holder', afterMove: 'KEEP' },
                destination: { systemUid: 'sys', lastUpdateTime: 't-sys' },
                item: { itemUsage: { uid: IN_SYSTEM_USAGE.uid } },
                displaced: {
                    expectedItemUid: 'item-a',
                    to: 'STOCK',
                    item: { itemUsage: { uid: STOCK_USAGE.uid } },
                },
            },
        ])
    })

    it('without Stock the current item defaults to Swap, never Trash', async () => {
        defaults = { ...DEFAULTS, stock: null }
        const spare = itemRow({
            inContainer: null,
            holder: { uid: 'holder', name: 'Holder', systemCode: null, parentPath: [] },
        })
        renderDialog({ mode: 'replace', preselectedItem: spare })
        expect(await screen.findByTestId('placement-displaced-SWAP')).toHaveAttribute(
            'data-state',
            'checked',
        )
        expect(screen.getByTestId('placement-displaced-TRASH')).toHaveAttribute(
            'data-state',
            'unchecked',
        )
    })

    it('without Stock and Swap the user has to choose', async () => {
        defaults = { ...DEFAULTS, stock: null }
        renderDialog({ mode: 'replace', preselectedItem: itemRow({ inContainer: 'TRASH' }) })
        expect(await screen.findByTestId('placement-displaced-TRASH')).toHaveAttribute(
            'data-state',
            'unchecked',
        )
        expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
    })

    it('an empty system opens as Add', async () => {
        details.sys = makeSystemDetail({ uid: 'sys', name: 'Empty', lastUpdateTime: 't-sys' })
        renderDialog({ mode: 'replace' })
        expect(await screen.findByTestId('item-picker')).toBeInTheDocument()
        expect(screen.queryByTestId('placement-displaced')).not.toBeInTheDocument()
    })
})

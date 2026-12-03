import type { SystemDetail } from '@/modules/shared/system/system-detail'
import { SystemLevel } from '@/types/constants/systemLevel'

import type { HierarchyNode } from '../../types'
import {
    canCreateUnderLeaf,
    canOfferCreateInEmptyFolder,
    collectConvertibleToLeafUids,
    collectTreeNodeUids,
    getGraphNodeFlagState,
    hasPhysicalItem,
    hasSpareFor,
    hasSpareParts,
    hasTreeNodeSubsystems,
} from '../predicates'

const statistics = (
    overrides: Partial<SystemDetail['statistics']>,
): SystemDetail['statistics'] => ({
    subsystemsCount: 0,
    directSubsystemsCount: 0,
    sparePartsCount: 0,
    sparesForCount: 0,
    minimalSpareParstCount: null,
    sparePartsCoverageSum: null,
    sp_coverage: null,
    ...overrides,
})

describe('hasPhysicalItem', () => {
    it('true when system.physicalItem is set', () => {
        expect(
            hasPhysicalItem({ physicalItem: { uid: 'p' } as SystemDetail['physicalItem'] }),
        ).toBe(true)
    })

    it('false when physicalItem is null', () => {
        expect(hasPhysicalItem({ physicalItem: null })).toBe(false)
    })
})

describe('hasSpareParts', () => {
    it.each([
        [1, true],
        [5, true],
        [0, false],
    ])('sparePartsCount %p -> %p', (count, expected) => {
        expect(
            hasSpareParts({
                physicalItem: null,
                statistics: statistics({ sparePartsCount: count }),
            }),
        ).toBe(expected)
    })
})

describe('hasSpareFor', () => {
    it.each([
        [1, true],
        [0, false],
    ])('sparesForCount %p -> %p', (count, expected) => {
        expect(
            hasSpareFor({ physicalItem: null, statistics: statistics({ sparesForCount: count }) }),
        ).toBe(expected)
    })
})

describe('hasTreeNodeSubsystems', () => {
    it('true when the node has child folders', () => {
        expect(hasTreeNodeSubsystems({ children: [{} as never], hasLeafChildren: false })).toBe(
            true,
        )
    })

    it('true when the node has end systems directly under it', () => {
        expect(hasTreeNodeSubsystems({ children: [], hasLeafChildren: true })).toBe(true)
    })

    it('false for an empty folder', () => {
        expect(hasTreeNodeSubsystems({ children: [], hasLeafChildren: false })).toBe(false)
    })
})

describe('canCreateUnderLeaf', () => {
    it('true when the leaf level allows children', () => {
        expect(canCreateUnderLeaf({ systemLevel: SystemLevel.KeySystems })).toBe(true)
    })

    it('false under Trash', () => {
        expect(canCreateUnderLeaf({ systemLevel: SystemLevel.Trash })).toBe(false)
    })

    it('false when the level is missing or unknown', () => {
        expect(canCreateUnderLeaf({ systemLevel: null })).toBe(false)
        expect(canCreateUnderLeaf({ systemLevel: 'NOPE' })).toBe(false)
    })
})

describe('canOfferCreateInEmptyFolder', () => {
    const base = {
        canEdit: true,
        parentLevel: SystemLevel.KeySystems,
        hasNarrowedQuery: false,
        directOnly: false,
        leavesCount: 0,
        hasChildFolders: false,
    }

    it('true for an editor on a folder whose level allows children', () => {
        expect(canOfferCreateInEmptyFolder(base)).toBe(true)
    })

    it('false without edit rights', () => {
        expect(canOfferCreateInEmptyFolder({ ...base, canEdit: false })).toBe(false)
    })

    it('false when the level allows no children or is unknown', () => {
        expect(canOfferCreateInEmptyFolder({ ...base, parentLevel: SystemLevel.Trash })).toBe(false)
        expect(canOfferCreateInEmptyFolder({ ...base, parentLevel: null })).toBe(false)
    })

    it('false in direct-only mode (deeper subsystems may exist)', () => {
        expect(canOfferCreateInEmptyFolder({ ...base, directOnly: true })).toBe(false)
    })

    it('false when the folder has leaves or child folders', () => {
        expect(canOfferCreateInEmptyFolder({ ...base, leavesCount: 2 })).toBe(false)
        expect(canOfferCreateInEmptyFolder({ ...base, hasChildFolders: true })).toBe(false)
    })

    it('false when search / filters may be hiding existing subsystems', () => {
        expect(canOfferCreateInEmptyFolder({ ...base, hasNarrowedQuery: true })).toBe(false)
    })
})

describe('collectConvertibleToLeafUids', () => {
    const node = (uid: string, children: HierarchyNode[] = [], hasLeafChildren = false) => ({
        uid,
        name: uid,
        systemLevel: SystemLevel.KeySystems,
        hasLeafChildren,
        children,
    })

    it('includes only non-root nodes without any subsystems', () => {
        const tree = [
            node('root-empty'),
            node('root', [
                node('empty'),
                node('with-leaves', [], true),
                node('with-folder', [node('deep')]),
            ]),
        ]

        expect([...collectConvertibleToLeafUids(tree)].sort()).toEqual(['deep', 'empty'])
    })
})

describe('collectTreeNodeUids', () => {
    it('collects every uid in the tree', () => {
        const tree = [
            {
                uid: 'r',
                name: 'r',
                systemLevel: SystemLevel.KeySystems,
                hasLeafChildren: false,
                children: [
                    {
                        uid: 'c',
                        name: 'c',
                        systemLevel: SystemLevel.KeySystems,
                        hasLeafChildren: false,
                        children: [],
                    },
                ],
            },
        ]
        expect([...collectTreeNodeUids(tree)].sort()).toEqual(['c', 'r'])
    })
})

describe('getGraphNodeFlagState', () => {
    const ctx = {
        isHierarchyReady: true,
        treeNodeUids: new Set(['root', 'folder', 'busy']),
        convertibleToLeafUids: new Set(['folder']),
    }

    it('an end system (not in the tree) can become a folder, not a leaf', () => {
        expect(getGraphNodeFlagState('leaf', ctx)).toEqual({
            isKnown: true,
            canConvertToFolder: true,
            canConvertToLeaf: false,
        })
    })

    it('an empty non-root folder can become a leaf', () => {
        expect(getGraphNodeFlagState('folder', ctx)).toEqual({
            isKnown: true,
            canConvertToFolder: false,
            canConvertToLeaf: true,
        })
    })

    it('roots and nodes with subsystems can do neither', () => {
        for (const uid of ['root', 'busy']) {
            expect(getGraphNodeFlagState(uid, ctx)).toEqual({
                isKnown: true,
                canConvertToFolder: false,
                canConvertToLeaf: false,
            })
        }
    })

    it('is unknown (both disabled) until the hierarchy has loaded', () => {
        expect(getGraphNodeFlagState('leaf', { ...ctx, isHierarchyReady: false })).toEqual({
            isKnown: false,
            canConvertToFolder: false,
            canConvertToLeaf: false,
        })
    })
})

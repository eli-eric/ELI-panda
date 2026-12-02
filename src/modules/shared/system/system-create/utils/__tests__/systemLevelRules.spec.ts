import { SystemLevel } from '@/types/constants/systemLevel'

import {
    canCreateUnder,
    getAllowedChildSystemLevels,
    getAllowedCreateLevels,
    getAllowedEditLevels,
} from '../systemLevelRules'

describe('getAllowedChildSystemLevels', () => {
    it('SystemDomain allows only TechnologyUnit', () => {
        expect(getAllowedChildSystemLevels(SystemLevel.SystemDomain)).toEqual([
            SystemLevel.TechnologyUnit,
        ])
    })

    it('TechnologyUnit allows TechnologyUnit, KeySystems, Trash', () => {
        expect(getAllowedChildSystemLevels(SystemLevel.TechnologyUnit)).toEqual([
            SystemLevel.TechnologyUnit,
            SystemLevel.KeySystems,
            SystemLevel.Trash,
        ])
    })

    it('KeySystems allows KeySystems, SubsystemsAndParts, Trash', () => {
        expect(getAllowedChildSystemLevels(SystemLevel.KeySystems)).toEqual([
            SystemLevel.KeySystems,
            SystemLevel.SubsystemsAndParts,
            SystemLevel.Trash,
        ])
    })

    it('SubsystemsAndParts allows SubsystemsAndParts, Trash', () => {
        expect(getAllowedChildSystemLevels(SystemLevel.SubsystemsAndParts)).toEqual([
            SystemLevel.SubsystemsAndParts,
            SystemLevel.Trash,
        ])
    })

    it('Trash allows nothing', () => {
        expect(getAllowedChildSystemLevels(SystemLevel.Trash)).toEqual([])
    })
})

describe('canCreateUnder', () => {
    it('returns true when parent has at least one allowed child level', () => {
        expect(canCreateUnder(SystemLevel.SystemDomain)).toBe(true)
        expect(canCreateUnder(SystemLevel.TechnologyUnit)).toBe(true)
        expect(canCreateUnder(SystemLevel.KeySystems)).toBe(true)
        expect(canCreateUnder(SystemLevel.SubsystemsAndParts)).toBe(true)
    })

    it('returns false for Trash', () => {
        expect(canCreateUnder(SystemLevel.Trash)).toBe(false)
    })
})

describe('getAllowedCreateLevels', () => {
    it('uses the parent rules for a child', () => {
        expect(getAllowedCreateLevels(SystemLevel.SystemDomain)).toEqual([
            SystemLevel.TechnologyUnit,
        ])
    })

    it('offers every level except Trash for a root (or a parent without a level)', () => {
        expect(getAllowedCreateLevels()).not.toContain(SystemLevel.Trash)
        expect(getAllowedCreateLevels(null)).toHaveLength(4)
    })
})

describe('getAllowedEditLevels', () => {
    it('uses the parent rules', () => {
        expect(getAllowedEditLevels(SystemLevel.TechnologyUnit, SystemLevel.KeySystems)).toEqual([
            SystemLevel.TechnologyUnit,
            SystemLevel.KeySystems,
            SystemLevel.Trash,
        ])
    })

    it('keeps a current level that breaks the rules', () => {
        expect(getAllowedEditLevels(SystemLevel.SystemDomain, SystemLevel.KeySystems)).toEqual([
            SystemLevel.KeySystems,
            SystemLevel.TechnologyUnit,
        ])
    })

    it('offers the root levels without a parent level', () => {
        expect(getAllowedEditLevels(null, SystemLevel.SystemDomain)).toEqual(
            getAllowedCreateLevels(),
        )
    })
})

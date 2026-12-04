import type { FC } from 'react'
import { useMemo, useState } from 'react'

import { useDebounce } from '@/hooks/useDebounce'

import { SYSTEM_TARGET_MIN_SEARCH, useSystemTargetSearch } from '../hooks/useSystemTargetSearch'
import type { PickedSystem } from '../types'
import type { TargetRules } from '../utils/placementPredicates'
import { isValidTarget } from '../utils/placementPredicates'
import { SystemTargetPickerView } from './SystemTargetPicker.comp'

const SEARCH_DEBOUNCE_MS = 300

interface SystemTargetPickerProps {
    value: PickedSystem | null
    onChange: (system: PickedSystem | null) => void
    rules: TargetRules
    /** extra constraint on top of the shared target rules (e.g. level rules for a parent) */
    isSelectable?: (system: PickedSystem) => boolean
    label?: string
    testId?: string
}

/**
 * The one system picker of the placement flow (and the containers admin): server search,
 * valid targets only (not self / own descendants / containers), occupied systems marked.
 */
export const SystemTargetPicker: FC<SystemTargetPickerProps> = ({
    value,
    onChange,
    rules,
    isSelectable,
    label,
    testId = 'system-target-picker',
}) => {
    const [search, setSearch] = useState('')
    const debouncedSearch: string = useDebounce(search, SEARCH_DEBOUNCE_MS)
    const { systems, isLoading, isSearchActive } = useSystemTargetSearch(debouncedSearch)

    const validSystems = useMemo(
        () =>
            systems.filter(
                system => isValidTarget(system, rules) && (!isSelectable || isSelectable(system)),
            ),
        [systems, rules, isSelectable],
    )

    return (
        <SystemTargetPickerView
            label={label}
            value={value}
            onClear={() => onChange(null)}
            search={search}
            onSearchChange={setSearch}
            isSearchActive={isSearchActive}
            isLoading={isLoading}
            systems={validSystems}
            onSelect={onChange}
            minSearch={SYSTEM_TARGET_MIN_SEARCH}
            testId={testId}
        />
    )
}

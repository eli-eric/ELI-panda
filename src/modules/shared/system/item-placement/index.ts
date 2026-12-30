// Physical item placement (Move / Replace / Add) + Stock/Trash containers.
// Behind `enableItemPlacementV2`; the containers admin is always on.
export type * from './api/placement.types'
export { CONTAINER_KIND, PLACEMENT_CONFLICT_CODE } from './api/placement.types'
export { DEFAULT_SYSTEMS_QUERY_KEY, PHYSICAL_ITEMS_QUERY_KEY } from './api/placementApi'
export { ContainerBadge } from './components/ContainerBadge.comp'
export { SystemTargetPicker } from './components/SystemTargetPicker.cont'
export { useDefaultSystems, useSaveDefaultSystems } from './hooks/useDefaultSystems'
export type { OpenPlacementDialogParams } from './hooks/useOpenPlacementDialog'
export { PLACEMENT_DIALOG_ID, useOpenPlacementDialog } from './hooks/useOpenPlacementDialog'
export type { PickedSystem, PlacementMode } from './types'
export { isItemPlacementEnabled } from './utils/featureFlag'
export { getContainerKindOf } from './utils/placementPredicates'
export { spareToItemRow } from './utils/spareToItemRow'

import { isFeatureEnabled } from '@/config/featureFlags'

/** New placement flow (rollout flag); the old Move / Assign / Use spare wizards stay while off. */
export const isItemPlacementEnabled = (): boolean => isFeatureEnabled('enableItemPlacementV2')

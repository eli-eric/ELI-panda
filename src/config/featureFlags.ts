/**
 * Feature flags configuration
 *
 * Enable or disable features across the application.
 * These flags are useful for development, debugging, and gradual feature rollouts.
 */

import { isLocalEnvironment, isProductionEnvironment } from '@/lib/environment/utils'

interface FeatureFlags {
    /**
     * Enable detailed HTTP request/response logging in fetchClient
     * Logs URL, method, status, content-type, and response body
     */
    enableHttpLogging: boolean

    /**
     * Enable detailed mutation logging in hooks
     * Logs mutation lifecycle: start, success, error with payloads
     */
    enableMutationLogging: boolean

    /**
     * Enable spare parts assignment functionality
     * Allows users to assign spare parts to systems
     */
    enableSparePartsAssignment: boolean

    /**
     * Enable detailed GraphQL request/response logging
     * Logs user context, request body, and response data
     */
    enableGraphqlLogging: boolean

    /**
     * Enable team-based responsibility features: Teams administration and the
     * one-time "outside your responsibility" confirm before editing a system.
     * The informational banner on the system stays visible regardless.
     */
    enableTeamResponsibility: boolean

    /**
     * New physical item placement flow (Move / Replace / Add item dialog, item picker,
     * Stock/Trash destinations). While off, the legacy Move / Assign / Use spare wizards stay.
     * Also enables spare "Use" (→ Replace) regardless of enableSparePartsAssignment.
     */
    enableItemPlacementV2: boolean
}

export const featureFlags: FeatureFlags = {
    enableHttpLogging: false,
    enableMutationLogging: false,
    enableSparePartsAssignment: !isProductionEnvironment(),
    enableGraphqlLogging: !isLocalEnvironment(),
    enableTeamResponsibility: !isProductionEnvironment(),
    enableItemPlacementV2: !isProductionEnvironment(),
}

/**
 * Helper function to check if a feature flag is enabled
 */
export const isFeatureEnabled = (flag: keyof FeatureFlags): boolean => {
    return featureFlags[flag]
}

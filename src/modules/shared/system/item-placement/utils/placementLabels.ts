import type { PlacementSystemRef } from '../api/placement.types'

/** "Name (CODE)" — the code only when the system has one. */
export const systemLabel = (system: Pick<PlacementSystemRef, 'name' | 'systemCode'>): string =>
    system.systemCode ? `${system.name} (${system.systemCode})` : system.name

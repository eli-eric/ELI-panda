import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface DashboardLayoutStore {
    isStatisticsOpen: boolean
    setStatisticsOpen: (open: boolean) => void
}

/** Dashboard section open/closed state, remembered per browser. */
export const useDashboardLayoutStore = create<DashboardLayoutStore>()(
    persist(
        set => ({
            isStatisticsOpen: false,
            setStatisticsOpen: open => set({ isStatisticsOpen: open }),
        }),
        { name: 'dashboard-layout' },
    ),
)

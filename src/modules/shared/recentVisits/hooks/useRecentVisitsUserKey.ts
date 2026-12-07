import { useSession } from 'next-auth/react'

/** Storage scope for recent visits: the session user's uid, or email as a fallback. */
export const useRecentVisitsUserKey = (): string | null => {
    const { data } = useSession()
    return data?.user?.uid || data?.user?.email || null
}

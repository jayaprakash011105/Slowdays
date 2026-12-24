import { useEffect, useState } from 'react'
import { cloud } from '../lib/cloud'
import { KEY } from '../lib/store'

export interface User { id: string; email: string }

/** Which account the copy on this device was last fetched for. */
export const JOINED = 'slowdays:synced'

const forget = () => [KEY, `${KEY}:unreadable`, JOINED].forEach((k) => localStorage.removeItem(k))

/** Signing out leaves nothing of the planner behind on the device. */
export async function signOut() {
  await cloud!.auth.signOut({ scope: 'local' })
  forget()
}

/** undefined while the saved session is being read, null when nobody is signed in. */
export function useAuth() {
  const [user, setUser] = useState<User | null | undefined>(cloud ? undefined : null)

  useEffect(() => {
    if (!cloud) return
    const { data } = cloud.auth.onAuthStateChange((_, session) => {
      const u = session?.user
      // Cleared before the planner opens, so one person never sees what another left here.
      if (u && localStorage.getItem(JOINED) !== u.id) forget()
      setUser((was) => (!u ? null : was?.id === u.id ? was : { id: u.id, email: u.email ?? '' }))
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return user
}

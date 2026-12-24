import { useCallback, useEffect, useRef, useState } from 'react'
import { cloud } from '../lib/cloud'
import { migrate, State } from '../lib/state'
import { Store } from '../lib/store'
import { merge, same } from '../lib/sync'
import { JOINED, signOut, User } from './useAuth'
import { ask } from './Confirm'


/** Keeps this person's copy on the device in step with their account. */
export function useSync(store: Store, user: User) {
  const [status, setStatus] = useState('')
  // A device that has not fetched this account yet has nothing of theirs to show.
  const [ready, setReady] = useState(() => localStorage.getItem(JOINED) === user.id)
  const latest = useRef(store)
  latest.current = store
  const running = useRef(false)
  const again = useRef(false)

  const sync = useCallback(async () => {
    if (!cloud) return false
    if (running.current) { again.current = true; return false }
    running.current = true
    try {
      // Retried when the other device saved in between reading and writing.
      for (let tries = 0; tries < 3; tries++) {
        const { data: row, error } = await cloud.from('planner').select('data, version').maybeSingle()
        if (error) throw error
        const theirs = row ? migrate(row.data) : null
        const combine = (s: State) => (theirs ? merge(s, theirs) : s)
        const mine = combine(latest.current.state)
        // Applied to whatever is current, so typing during the request is not lost.
        const apply = () => latest.current.receive((s) => {
          const next = combine(s)
          return same(next, s) ? s : next
        })
        if (!row) {
          const { error: failed } = await cloud.from('planner').insert({ user_id: user.id, data: mine, version: 1 })
          if (failed) continue
        } else {
          apply()
          if (!same(mine, row.data)) {
            const { data: saved, error: failed } = await cloud.from('planner')
              .update({ data: mine, version: row.version + 1, updated_at: new Date().toISOString() })
              .eq('user_id', user.id).eq('version', row.version).select('version')
            if (failed) throw failed
            if (!saved.length) continue
          }
        }
        localStorage.setItem(JOINED, user.id)
        setReady(true)
        setStatus(`Synced at ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`)
        return true
      }
      setStatus('Could not sync yet. It will try again.')
    } catch {
      setStatus(navigator.onLine ? 'Could not sync yet. It will try again.' : 'Offline. Changes are kept on this device.')
    } finally {
      running.current = false
      if (again.current) { again.current = false; setTimeout(() => latestSync.current(), 500) }
    }
    return false
  }, [user])
  const latestSync = useRef(sync)
  latestSync.current = sync

  // Shortly after any change, on coming back to the app, and now and then while it is open.
  useEffect(() => {
    const id = setTimeout(sync, 2500)
    return () => clearTimeout(id)
  }, [store.state, user, sync])

  useEffect(() => {
    const now = () => { if (document.visibilityState === 'visible') latestSync.current() }
    now()
    const id = setInterval(now, 60000)
    window.addEventListener('focus', now)
    window.addEventListener('online', now)
    document.addEventListener('visibilitychange', now)
    return () => {
      clearInterval(id)
      window.removeEventListener('focus', now)
      window.removeEventListener('online', now)
      document.removeEventListener('visibilitychange', now)
    }
  }, [user])

  return {
    email: user.email,
    status,
    ready,
    syncNow: sync,
    changePassword: async (password: string) => (await cloud!.auth.updateUser({ password })).error?.message ?? '',
    // What is not yet online would be lost with the device's copy, so that is asked about first.
    signOut: async () => {
      // A save already under way finishes first, so it is not mistaken for a failed one.
      for (let i = 0; i < 50 && running.current; i++) await new Promise((r) => setTimeout(r, 100))
      if (ready && !(await sync()) && !(await ask('Sign out anyway?', 'Some changes may not be saved online yet.', 'Sign out', false))) return
      await signOut()
    },
  }
}

export type Sync = ReturnType<typeof useSync>

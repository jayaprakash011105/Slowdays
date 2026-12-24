import { useCallback, useEffect, useRef, useState } from 'react'
import { cloud } from '../lib/cloud'
import { migrate, State } from '../lib/state'
import { Store } from '../lib/store'
import { arrive, same } from '../lib/sync'

const JOINED = 'slowdays:synced'

export function useSync(store: Store) {
  const [user, setUser] = useState<{ id: string; email: string } | null>(null)
  const [status, setStatus] = useState('')
  const latest = useRef(store)
  latest.current = store
  const running = useRef(false)
  const again = useRef(false)

  useEffect(() => {
    if (!cloud) return
    const { data } = cloud.auth.onAuthStateChange((_, session) => {
      const u = session?.user
      setUser((was) => (!u ? null : was?.id === u.id ? was : { id: u.id, email: u.email ?? '' }))
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const sync = useCallback(async () => {
    if (!cloud || !user) return
    if (running.current) { again.current = true; return }
    running.current = true
    try {
      // Retried when the other device saved in between reading and writing.
      for (let tries = 0; tries < 3; tries++) {
        const { data: row, error } = await cloud.from('planner').select('data, version').maybeSingle()
        if (error) throw error
        const owner = localStorage.getItem(JOINED)
        const theirs = row ? migrate(row.data) : null
        const combine = (s: State) => arrive(s, theirs, owner, user.id)
        const mine = combine(latest.current.state)
        // Applied to whatever is current, so typing during the request is not lost.
        const apply = () => latest.current.receive((s) => {
          const next = combine(s)
          return same(next, s) ? s : next
        })
        if (!row) {
          const { error: failed } = await cloud.from('planner').insert({ user_id: user.id, data: mine, version: 1 })
          if (failed) continue
          if (owner && owner !== user.id) latest.current.receive(() => mine)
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
        setStatus(`Synced at ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`)
        return
      }
      setStatus('Could not sync yet. It will try again.')
    } catch {
      setStatus(navigator.onLine ? 'Could not sync yet. It will try again.' : 'Offline. Changes are kept on this device.')
    } finally {
      running.current = false
      if (again.current) { again.current = false; setTimeout(() => latestSync.current(), 500) }
    }
  }, [user])
  const latestSync = useRef(sync)
  latestSync.current = sync

  // Shortly after any change, on coming back to the app, and now and then while it is open.
  useEffect(() => {
    if (!user) return
    const id = setTimeout(sync, 2500)
    return () => clearTimeout(id)
  }, [store.state, user, sync])

  useEffect(() => {
    if (!user) return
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
    available: !!cloud,
    email: user?.email ?? null,
    status,
    syncNow: sync,
    signIn: async (email: string, password: string) => {
      const { error } = await cloud!.auth.signInWithPassword({ email, password })
      return error?.message ?? ''
    },
    signUp: async (email: string, password: string) => {
      const { data, error } = await cloud!.auth.signUp({ email, password })
      return error?.message ?? (data.session ? '' : 'Check your email to confirm the account, then sign in.')
    },
    // Anything not yet saved goes up first, since another account on this device would replace it.
    signOut: async () => { await sync(); await cloud!.auth.signOut({ scope: 'local' }); setStatus('') },
  }
}

export type Sync = ReturnType<typeof useSync>

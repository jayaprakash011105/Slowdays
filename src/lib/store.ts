import { useEffect, useState } from 'react'
import { toast } from '../components/Toasts'
import { dayKey } from './dates'
import { Habit, isWater, valueOn, WATER_MAX_L } from './habits'
import { Collection, fresh, migrate, State } from './state'
import { stamp } from './sync'

const KEY = 'slowdays:v1'

function load(): State {
  const raw = localStorage.getItem(KEY)
  if (!raw) return fresh()
  try {
    const s = JSON.parse(raw)
    if (s.version === 1 && Array.isArray(s.habits)) return migrate(s)
  } catch {
    /* fall through and keep a copy */
  }
  localStorage.setItem(`${KEY}:unreadable`, raw)
  return fresh()
}

const withValue = (s: State, id: string, day: string, value: number): State => {
  const water = s.habits.some((h) => h.id === id && isWater(h))
  const kept = Math.max(0, water ? Math.min(WATER_MAX_L, value) : value)
  return { ...s, logs: { ...s.logs, [day]: { ...s.logs[day], [id]: { value: kept, updatedAt: Date.now() } } } }
}

/** Adds the running minutes to the day the timer started on. */
const stopped = (s: State): State => {
  if (!s.timer) return s
  const { habitId, startedAt } = s.timer
  const day = dayKey(new Date(startedAt))
  const minutes = (Date.now() - startedAt) / 60000
  return { ...withValue(s, habitId, day, valueOn(s.logs, habitId, day) + minutes), timer: null }
}

export function useStore() {
  const [state, setRaw] = useState(load)
  /** Every change made here is timed; what arrives from another device is not. */
  const setState = (change: (s: State) => State) => setRaw((s) => stamp(s, change(s)))

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      toast('Storage is full', 'Remove a photo from your vision board')
    }
  }, [state])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue && e.newValue !== JSON.stringify(state)) setRaw(load())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [state])

  type AnyItem = State[Collection][number]

  return {
    state,
    receive: (change: (s: State) => State) => setRaw(change),
    patch: (p: Partial<State> | ((s: State) => Partial<State>)) => setState((s) => ({ ...s, ...(typeof p === 'function' ? p(s) : p) })),
    /** Add or replace one record. Editing a sample makes it the user's own. */
    put: <C extends Collection>(c: C, item: State[C][number]) =>
      setState((s) => {
        const list = s[c] as AnyItem[]
        const next = { ...item, updatedAt: Date.now(), sample: false }
        return { ...s, [c]: list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? next : x)) : [...list, next] }
      }),
    remove: (c: Collection, id: string) =>
      setState((s) => ({ ...s, [c]: (s[c] as AnyItem[]).map((x) => (x.id === id ? { ...x, deleted: true, updatedAt: Date.now() } : x)) })),
    clearSamples: () =>
      setState((s) => {
        const keep = <T extends { sample?: boolean }>(l: T[]) => l.map((x) => (x.sample ? { ...x, sample: false, deleted: true, updatedAt: Date.now() } : x))
        return { ...s, tasks: keep(s.tasks), events: keep(s.events), books: keep(s.books), goals: keep(s.goals), visions: keep(s.visions), notes: keep(s.notes) }
      }),
    setValue: (id: string, day: string, value: number) => setState((s) => withValue(s, id, day, value)),
    addValue: (id: string, day: string, delta: number) => setState((s) => withValue(s, id, day, valueOn(s.logs, id, day) + delta)),
    startTimer: (habitId: string) => setState((s) => ({ ...stopped(s), timer: { habitId, startedAt: Date.now() } })),
    stopTimer: () => setState(stopped),
    saveHabit: (h: Habit) =>
      setState((s) => {
        const next = { ...h, updatedAt: Date.now() }
        const exists = s.habits.some((x) => x.id === h.id)
        return { ...s, habits: exists ? s.habits.map((x) => (x.id === h.id ? next : x)) : [...s.habits, next] }
      }),
    removeHabit: (id: string) =>
      setState((s) => ({
        ...s,
        timer: s.timer?.habitId === id ? null : s.timer,
        habits: s.habits.map((h) => (h.id === id ? { ...h, deleted: true, updatedAt: Date.now() } : h)),
      })),
  }
}

export type Store = ReturnType<typeof useStore>

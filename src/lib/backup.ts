import { Collection, migrate, State } from './state'

const LISTS: ('habits' | Collection)[] = ['habits', 'tasks', 'events', 'books', 'goals', 'visions', 'notebooks', 'notes', 'money', 'bills']

/**
 * Brings back what a backup file holds. It only adds and overwrites, so nothing made since is lost,
 * and everything restored is timed now so that it wins over an earlier deletion on another device.
 */
export function restore(current: State, text: string, now: number): State {
  const data = JSON.parse(text)
  if (data?.version !== 1 || !Array.isArray(data.habits)) throw new Error('Not a Slowdays backup')
  const file = migrate(data)
  const next = { ...current }
  const set = next as unknown as Record<string, unknown>
  for (const k of LISTS) {
    const back = new Map((file[k] as { id: string; deleted?: boolean }[]).filter((x) => !x.deleted).map((x) => [x.id, { ...x, updatedAt: now }]))
    const have = new Set(current[k].map((x) => x.id))
    set[k] = [...current[k].map((x) => back.get(x.id) ?? x), ...[...back.values()].filter((x) => !have.has(x.id))]
  }
  next.logs = { ...current.logs }
  for (const [day, entries] of Object.entries(file.logs)) {
    next.logs[day] = { ...current.logs[day], ...Object.fromEntries(Object.entries(entries).map(([id, e]) => [id, { ...e, updatedAt: now }])) }
  }
  next.journal = { ...current.journal, ...Object.fromEntries(Object.entries(file.journal).map(([day, e]) => [day, { ...e, updatedAt: now }])) }
  next.sleep = { ...current.sleep, ...file.sleep }
  next.mood = { ...current.mood, ...file.mood }
  next.review = { ...current.review, ...file.review }
  next.limits = { ...current.limits, ...file.limits }
  const { name, word, look, readingGoal, budget, countdown, links, spending } = file
  return { ...next, name, word, look, readingGoal, budget, countdown, links, spending }
}

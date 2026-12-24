import { fresh, State } from './state'

/**
 * Combines two copies of the planner. Records carry their own updatedAt; everything else
 * has its change time in `stamps`. The newer change wins, and `theirs` wins a tie.
 */

const MAPS = ['limits', 'sleep', 'mood', 'review'] as const
const VALUES = ['name', 'theme', 'readingGoal', 'budget', 'word', 'links', 'spending', 'countdown', 'timer'] as const
const LISTS = ['habits', 'tasks', 'events', 'books', 'goals', 'visions', 'notebooks', 'notes', 'money', 'bills'] as const

type Timed = { updatedAt: number }
type Dict = Record<string, unknown>

/** Notes when each thing without its own time was changed. */
export function stamp(prev: State, next: State, now = Date.now()): State {
  if (prev === next) return next
  const changed: Record<string, number> = {}
  for (const k of VALUES) if (prev[k] !== next[k]) changed[k] = now
  for (const k of MAPS) {
    if (prev[k] === next[k]) continue
    const a = prev[k] as Dict, b = next[k] as Dict
    for (const x of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[x] !== b[x]) changed[`${k}/${x}`] = now
  }
  return Object.keys(changed).length ? { ...next, stamps: { ...next.stamps, ...changed } } : next
}

const newer = <T extends Timed>(mine: T | undefined, theirs: T | undefined): T =>
  (!theirs || (mine && mine.updatedAt > theirs.updatedAt) ? mine : theirs)!

function byId<T extends Timed & { id: string }>(mine: T[], theirs: T[]): T[] {
  const other = new Map(theirs.map((x) => [x.id, x]))
  const have = new Set(mine.map((x) => x.id))
  return [...mine.map((x) => newer(x, other.get(x.id))), ...theirs.filter((x) => !have.has(x.id))]
}

function byKey<T extends Timed>(mine: Record<string, T>, theirs: Record<string, T>): Record<string, T> {
  return Object.fromEntries([...new Set([...Object.keys(mine), ...Object.keys(theirs)])].map((k) => [k, newer(mine[k], theirs[k])]))
}

export function merge(mine: State, theirs: State): State {
  const out = { ...mine, ...theirs } as State
  const set = out as unknown as Dict
  const at = (s: State, key: string) => s.stamps?.[key] ?? 0
  const mineWins = (key: string) => at(mine, key) > at(theirs, key)

  for (const k of LISTS) set[k] = byId<any>(mine[k], theirs[k] ?? [])
  for (const k of VALUES) set[k] = mineWins(k) || theirs[k] === undefined ? mine[k] : theirs[k]
  for (const k of MAPS) {
    const a = mine[k] as Dict, b = (theirs[k] ?? {}) as Dict
    const entries: [string, unknown][] = []
    for (const x of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const key = `${k}/${x}`
      // A newer removal wins too; with no times at all, whichever side has it keeps it.
      const value = mineWins(key) ? a[x] : at(theirs, key) > at(mine, key) ? b[x] : b[x] ?? a[x]
      if (value !== undefined) entries.push([x, value])
    }
    set[k] = Object.fromEntries(entries)
  }
  out.logs = Object.fromEntries([...new Set([...Object.keys(mine.logs), ...Object.keys(theirs.logs ?? {})])]
    .map((day) => [day, byKey(mine.logs[day] ?? {}, theirs.logs?.[day] ?? {})]))
  out.journal = byKey(mine.journal, theirs.journal ?? {})
  out.stamps = Object.fromEntries([...new Set([...Object.keys(mine.stamps ?? {}), ...Object.keys(theirs.stamps ?? {})])]
    .map((k) => [k, Math.max(at(mine, k), at(theirs, k))]))
  return out
}

/** A device joining for the first time brings what was typed on it, not its examples. */
export function withoutSamples(s: State): State {
  const out = { ...s }
  for (const k of LISTS) (out as unknown as Dict)[k] = (s[k] as { sample?: boolean }[]).filter((x) => !x.sample)
  return out
}

/**
 * What this device should hold once it meets a signed-in account. `owner` is whoever last synced here;
 * one person's planner must never be carried into another's account.
 */
export function arrive(local: State, theirs: State | null, owner: string | null, user: string): State {
  const someoneElses = !!owner && owner !== user
  if (!theirs) return someoneElses ? fresh() : local
  if (someoneElses) return theirs
  return merge(owner ? local : withoutSamples(local), theirs)
}

/** Equal whatever order the keys come back from the database in. */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
  const x = a as Dict, y = b as Dict
  const keys = (o: Dict) => Object.keys(o).filter((k) => o[k] !== undefined)
  return keys(x).length === keys(y).length && keys(x).every((k) => same(x[k], y[k]))
}

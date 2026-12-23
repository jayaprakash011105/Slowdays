import type { Goal, State } from './state'

export const CATEGORIES = [
  { id: 'mind', label: 'Mind', color: '#9a82c9', icon: 'mind' },
  { id: 'growth', label: 'Growth', color: '#549b8f', icon: 'read' },
  { id: 'work', label: 'Work & Study', color: '#6d8db3', icon: 'work' },
  { id: 'money', label: 'Money', color: '#7da384', icon: 'save' },
  { id: 'health', label: 'Health & Body', color: '#cc8463', icon: 'move' },
  { id: 'people', label: 'People', color: '#c96b8a', icon: 'call' },
  { id: 'family', label: 'Family', color: '#b97fa8', icon: 'family' },
  { id: 'home', label: 'Home', color: '#a98a6a', icon: 'home' },
  { id: 'travel', label: 'Travel', color: '#4f93b8', icon: 'travel' },
  { id: 'creative', label: 'Creativity', color: '#d2753f', icon: 'creative' },
  { id: 'self', label: 'Self-care', color: '#cf7d9c', icon: 'care' },
  { id: 'spirit', label: 'Spirituality', color: '#7f86c4', icon: 'spirit' },
  { id: 'fun', label: 'Fun & Adventure', color: '#c99a32', icon: 'fun' },
]

export const categoryOf = (g: Goal) => CATEGORIES.find((c) => c.id === g.category) ?? CATEGORIES[1]

/** A goal can count books finished in the library instead of a habit. */
export const BOOKS = 'books'

type Sources = Pick<State, 'habits' | 'logs' | 'books'>

/** What the linked habit or library adds up to, from the day the goal started counting. */
export function counted(g: Goal, s: Sources): number {
  if (!g.habitId) return 0
  if (g.habitId === BOOKS) return s.books.filter((b) => !b.deleted && !b.sample && b.page >= b.pages).length
  const habit = s.habits.find((h) => h.id === g.habitId)
  if (!habit) return 0
  const values = Object.entries(s.logs).filter(([day]) => !g.since || day >= g.since).map(([, e]) => e[habit.id]?.value ?? 0)
  // Hours add up timer minutes; matching units add up amounts; otherwise count the days it was done.
  if (habit.kind === 'timer' && /^h(ou)?rs?$/i.test(g.unit)) return +(values.reduce((a, b) => a + b, 0) / 60).toFixed(1)
  if (habit.kind === 'count' && g.unit.toLowerCase() === habit.unit.toLowerCase()) return +values.reduce((a, b) => a + b, 0).toFixed(1)
  return values.filter((v) => v >= habit.target).length
}

export function progressOf(g: Goal, s: Sources) {
  const steps = g.kind === 'steps' ? g.steps ?? [] : null
  const target = steps ? steps.length : g.target
  const current = steps ? steps.filter((x) => x.done).length : Math.max(0, +(counted(g, s) + g.current).toFixed(1))
  return { current, target, share: target ? Math.min(1, current / target) : 0 }
}

/** The quarter marks passed when progress moves from one value to another, highest first. */
export const crossed = (before: number, after: number) => [1, 0.75, 0.5, 0.25].filter((m) => before < m && after >= m)

/** Moves one item to another place in the list. */
export function move<T>(list: T[], from: number, to: number): T[] {
  const next = [...list]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

export const amount = (n: number, unit: string) => (/^[₹$€£]$/.test(unit) ? `${unit}${n.toLocaleString('en-IN')}` : `${n.toLocaleString()} ${unit}`)

import { SPENDING } from './money'
import { addDays } from './dates'
import { GLASS_L, Habit, Logs, WATER_GOAL_L, WATER_MAX_L } from './habits'

/** Every record keeps updatedAt and is only marked deleted, so a later sync can merge it. */
export interface Item { id: string; updatedAt: number; deleted?: boolean; sample?: boolean }
/** A task with an empty day is waiting in "Someday". */
export interface Task extends Item { title: string; day: string; done: boolean }
export type Repeat = 'daily' | 'weekdays' | 'weekly'
/** An empty time means all day. A repeating event starts on its day. */
export interface Event extends Item { title: string; day: string; time: string; end?: string; color?: string; repeat?: Repeat; doneDays?: string[] }
export interface Book extends Item { title: string; author: string; page: number; pages: number; color: string; note?: string; want?: boolean; rating?: number; finishedOn?: string }
export interface Goal extends Item { title: string; current: number; target: number; unit: string; category?: string; deadline?: string; why?: string; kind?: 'count' | 'steps'; habitId?: string; since?: string; steps?: { id: string; title: string; done: boolean; date?: string }[] }
export interface Vision extends Item {
  title: string; note: string; color: string
  area?: string; by?: string; photo?: string; scene?: number
  /** The day it came true. */
  done?: string
  /** A written sticky note rather than a wish; its words are the title. */
  kind?: 'note'
  /** Where it was dragged to on the canvas: x as a share of the free width, y in pixels. */
  x?: number; y?: number
}
export interface Notebook extends Item { name: string; color: string; art: number }
export interface Note extends Item { book: string; title: string; body: string; day: string; pinned?: boolean }
export interface Money extends Item { title: string; amount: number; day: string; category?: string; income?: boolean; billId?: string }
/** Something paid every month, on the same day of it. */
export interface Bill extends Item { title: string; amount: number; dueDay: number }

export interface State {
  version: 1
  name: string
  theme: string
  /** 'auto' follows the time of day; otherwise the look that always shows. */
  look: 'auto' | 'dawn' | 'day' | 'dusk' | 'night'
  readingGoal: number
  budget: number
  /** Monthly limit for a spending category; none means no limit. */
  limits: Record<string, number>
  /** One word to steer the year by. */
  word: string
  /** Strings on the vision board, each joining two wishes by id. */
  links: [string, string][]
  /** Spending categories. All of them, the starting ones too, can be changed or deleted. */
  spending: { id: string; label: string; icon: string; color: string }[]
  countdown: { title: string; date: string }
  habits: Habit[]
  logs: Logs
  timer: { habitId: string; startedAt: number } | null
  tasks: Task[]
  events: Event[]
  books: Book[]
  goals: Goal[]
  visions: Vision[]
  notebooks: Notebook[]
  notes: Note[]
  money: Money[]
  bills: Bill[]
  sleep: Record<string, number>
  mood: Record<string, { face?: number; energy?: number }>
  review: Record<string, { well: string; wait: string; next: string; sealed?: boolean; claimed?: boolean }>
  journal: Record<string, { good: string[]; mind: string; tags?: string[]; updatedAt: number }>
  /** When settings and daily entries without their own time were last changed, for sync. */
  stamps: Record<string, number>
  /** When the planner was last started over. Anything from before that is thrown away. */
  resetAt: number
}

export type Collection = 'tasks' | 'events' | 'books' | 'goals' | 'visions' | 'money' | 'bills' | 'notebooks' | 'notes'

const categories = () => SPENDING.map(({ id, label, icon, color }) => ({ id, label, icon, color }))

/** A new planner holds only the spending categories: everything else is something its owner typed. */
export function fresh(): State {
  return { version: 1, name: '', theme: 'mocha', look: 'auto', readingGoal: 0, budget: 0, limits: {}, word: '', links: [], spending: categories(), countdown: { title: '', date: '' }, habits: [], logs: {}, timer: null, sleep: {}, mood: {}, review: {}, journal: {}, stamps: {}, resetAt: 0, tasks: [], events: [], books: [], goals: [], visions: [], notebooks: [], notes: [], money: [], bills: [] }
}

/** Earlier builds filled a new planner with examples and starter habits. Whatever was never touched goes. */
function withoutDefaults(s: State) {
  const mine = <T extends { sample?: boolean }>(l: T[]) => l.filter((x) => !x.sample)
  s.tasks = mine(s.tasks)
  s.events = mine(s.events)
  s.books = mine(s.books)
  s.goals = mine(s.goals)
  s.visions = mine(s.visions)
  s.notes = mine(s.notes)
  s.habits = s.habits.filter((h) => h.updatedAt !== 0 || Object.values(s.logs).some((day) => (day[h.id]?.value ?? 0) > 0))
  s.notebooks = s.notebooks.filter((b) => b.updatedAt !== 0 || s.notes.some((n) => n.book === b.id))
  // Nobody chose this budget: it was the one every planner started with.
  if (s.budget === 30000 && !s.stamps.budget) s.budget = 0
}

/** Water used to be counted in glasses. Each day keeps the same share of the goal. */
function toLitres(s: State) {
  for (const h of s.habits.filter((x) => x.icon === 'water' && x.unit === 'glasses')) {
    s.logs = Object.fromEntries(Object.entries(s.logs).map(([day, entries]) => {
      const e = entries[h.id]
      if (!e) return [day, entries]
      const value = Math.min(WATER_MAX_L, Math.round((e.value / h.target) * WATER_GOAL_L / GLASS_L) * GLASS_L)
      return [day, { ...entries, [h.id]: { ...e, value } }]
    }))
    s.habits = s.habits.map((x) => (x.id === h.id ? { ...x, unit: 'L', target: WATER_GOAL_L } : x))
  }
}

/** Accepts anything saved by an earlier build and fills in what is new, keeping the user's data. */
export function migrate(saved: Partial<State>): State {
  const next = { ...fresh(), ...saved } as State
  toLitres(next)
  // To-do lines used to be kept apart from the writing; they are now lines of the page.
  next.notes = next.notes.map((n) => {
    const { checks, ...rest } = n as Note & { checks?: { text: string; done: boolean }[] }
    if (!checks) return n
    return { ...rest, body: [rest.body, ...checks.map((c) => `[${c.done ? 'x' : ' '}] ${c.text}`)].filter(Boolean).join('\n') }
  })
  withoutDefaults(next)
  // Money needs somewhere to file things, so a list with nothing in it gets the usual ones.
  if (!next.spending.length) next.spending = categories()
  return next
}

export const live = <T extends Item>(items: T[]) => items.filter((i) => !i.deleted)

export const lastDays = (today: string, n: number) => Array.from({ length: n }, (_, i) => addDays(today, i - n + 1))

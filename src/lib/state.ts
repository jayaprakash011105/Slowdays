import { SPENDING } from './money'
import { addDays, dayKey } from './dates'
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
}

export type Collection = 'tasks' | 'events' | 'books' | 'goals' | 'visions' | 'money' | 'bills' | 'notebooks' | 'notes'

const starter = (id: string, name: string, icon: string, color: string, kind: Habit['kind'] = 'check', target = 1, unit = ''): Habit =>
  ({ id, name, icon, color, kind, target, unit, createdAt: dayKey(), updatedAt: 0 })

export const starterHabits = (): Habit[] => [
  starter('water', 'Drink water', 'water', '#5b96c4', 'count', WATER_GOAL_L, 'L'),
  starter('move', 'Gym / workout', 'move', '#c97560', 'timer', 45, 'min'),
  starter('sleep', 'Sleep', 'sleep', '#7a7fc4'),
  starter('meditate', 'Meditation', 'mind', '#6f9a7a', 'timer', 10, 'min'),
  starter('read', 'Read', 'read', '#a98563', 'count', 20, 'pages'),
  starter('work', 'Deep work', 'work', '#607fa3', 'timer', 120, 'min'),
  starter('skin-am', 'Skincare AM', 'care', '#d8917c'),
  starter('skin-pm', 'Skincare PM', 'care', '#b4739f'),
  starter('nospend', 'No-spend day', 'save', '#7d9c6b'),
  starter('family', 'Call family', 'call', '#c95f80'),
  starter('steps', 'Steps', 'walk', '#c2924a', 'count', 8000, 'steps'),
  starter('journal', 'Journaling', 'write', '#a9805f'),
  starter('language', 'Learn a language', 'learn', '#5f8f95', 'timer', 15, 'min'),
  starter('clean', 'Clean 10 minutes', 'clean', '#8f7fb0'),
]

/** Examples so the home screen is not bare on day one. No habit history is faked. */
function samples() {
  const today = dayKey()
  const base = (id: string) => ({ id: `sample-${id}`, updatedAt: 0, sample: true })
  return {
    tasks: ['Plan the week', 'Book the dentist', 'Tidy the desk'].map((title, i) => ({ ...base(`t${i}`), title, day: today, done: false })),
    events: [['Morning walk', '07:00'], ['Team stand-up', '09:30'], ['Lunch', '13:00'], ['Gym', '18:00']].map(([title, time], i) => ({ ...base(`e${i}`), title, time, day: today })),
    books: ([
      ['Atomic Habits', 'James Clear', 74, 320, '#2f6591'], ['Four Thousand Weeks', 'Oliver Burkeman', 40, 288, '#d9a83c'],
      ['Piranesi', 'Susanna Clarke', 272, 272, '#6d2740'], ['Deep Work', 'Cal Newport', 296, 296, '#22262f'], ['Circe', 'Madeline Miller', 393, 393, '#b9813a'],
      ['Educated', 'Tara Westover', 334, 334, '#a84a45'], ['The Overstory', 'Richard Powers', 502, 502, '#2f5540'], ['Normal People', 'Sally Rooney', 266, 266, '#85a894'],
      ['The Midnight Library', 'Matt Haig', 304, 304, '#24406b'], ['Klara and the Sun', 'Kazuo Ishiguro', 303, 303, '#b8332f'], ['Braiding Sweetgrass', 'Robin Wall Kimmerer', 390, 390, '#4f7a4a'], ['Quiet', 'Susan Cain', 333, 333, '#8a7ab5'],
      ['The Creative Act', 'Rick Rubin', 432, 432, '#e8dfcb'], ['Pachinko', 'Min Jin Lee', 490, 490, '#8d2f55'], ['Wintering', 'Katherine May', 288, 288, '#7b9ab8'], ['The Song of Achilles', 'Madeline Miller', 378, 378, '#2f6f6a'],
      ['Convenience Store Woman', 'Sayaka Murata', 176, 176, '#b8432f'], ['Stoner', 'John Williams', 288, 288, '#e8dfcb'], ['A Gentleman in Moscow', 'Amor Towles', 462, 462, '#4f6d46'],
      ['Hamnet', "Maggie O'Farrell", 372, 372, '#6d2740'], ['Station Eleven', 'Emily St. John Mandel', 336, 336, '#52447a'], ['Small Things Like These', 'Claire Keegan', 128, 128, '#2f5f8a'],
    ] as const).map(([title, author, page, pages, color], i) => ({ ...base(`b${i}`), title, author, page, pages, color })),
    goals: [
      { ...base('g1'), title: 'Meditate 100 times', why: 'A quieter head, one breath at a time.', category: 'mind', deadline: '2027-03-31', current: 0, target: 100, unit: 'sessions', habitId: 'meditate', since: today },
      { ...base('g0'), title: 'Read 24 books', why: 'Less scrolling, more stories.', category: 'growth', deadline: '2027-08-31', current: 0, target: 24, unit: 'books' },
      { ...base('g2'), title: 'Launch my newsletter', why: 'Share what I learn.', category: 'work', deadline: '2027-04-30', current: 0, target: 1, unit: 'steps', kind: 'steps' as const,
        steps: ['Pick a name', 'Write three issues ahead', 'Design the template', 'Tell twenty friends', 'Hit send'].map((title, i) => ({ id: `s${i}`, title, done: false })) },
      { ...base('g3'), title: 'Study a language for 100 hours', why: 'To order dinner without pointing.', category: 'growth', deadline: '2027-09-30', current: 0, target: 100, unit: 'hours', habitId: 'language', since: today },
      { ...base('g4'), title: 'Run a 10K', why: 'Stronger than last year.', category: 'health', deadline: '2027-05-31', current: 0, target: 1, unit: 'steps', kind: 'steps' as const,
        steps: ['Buy good shoes', 'Run 2 km without stopping', 'Run 5 km', 'Sign up for a race'].map((title, i) => ({ id: `r${i}`, title, done: false })) },
      { ...base('g5'), title: 'Save a ₹1,00,000 safety net', why: 'Calm money, calm mind.', category: 'money', deadline: '2027-10-31', current: 0, target: 100000, unit: '₹' },
    ],
    visions: [
      { ...base('v0'), title: 'See the mountains', note: 'Pick a month', color: '#6f9a9f' },
      { ...base('v1'), title: 'A calmer morning', note: 'No phone first hour', color: '#c98a62' },
      { ...base('v2'), title: 'A week by the sea', note: 'Start saving', color: '#8c80b5' },
    ],
    // The shelf starts with real books, not samples, so clearing the examples never strands a page written in one.
    notebooks: ([['ideas', 'Ideas', '#8d2f55', 0], ['lists', 'Lists', '#4f6d46', 4], ['gifts', 'Gifts', '#2f6591', 3], ['recipes', 'Recipes', '#b9813a', 1]] as const)
      .map(([id, name, color, art]): Notebook => ({ id: `nb-${id}`, updatedAt: 0, name, color, art })),
    notes: [{ ...base('n0'), book: 'nb-ideas', title: 'Ideas for January', body: 'Start slow. Walk before work,\nand keep Sundays free.\n[x] Buy a notebook\n[ ] Book the dentist', day: today }] as Note[],
    money: [] as Money[],
    bills: [] as Bill[],
  }
}

export function fresh(): State {
  return { version: 1, name: '', theme: 'mocha', readingGoal: 24, budget: 30000, limits: {}, word: '', links: [], spending: SPENDING.map(({ id, label, icon, color }) => ({ id, label, icon, color })), countdown: { title: 'New Year', date: '2027-01-01' }, habits: starterHabits(), logs: {}, timer: null, sleep: {}, mood: {}, review: {}, journal: {}, stamps: {}, ...samples() }
}

/** Stage 1 starter names. Ones the user never edited take the current defaults. */
const RENAMED: Record<string, string> = { move: 'Move your body', sleep: 'Sleep on time', meditate: 'Meditate', journal: 'Journal' }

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
  const base = fresh()
  const next = { ...base, ...saved } as State
  if (!saved.tasks) {
    const have = new Set(next.habits.map((h) => h.id))
    next.habits = [...next.habits, ...base.habits.filter((h) => !have.has(h.id))]
  }
  next.habits = next.habits.map((h) => {
    if (h.updatedAt !== 0 || RENAMED[h.id] !== h.name) return h
    const now = base.habits.find((x) => x.id === h.id)!
    return { ...now, createdAt: h.createdAt }
  })
  toLitres(next)
  // To-do lines used to be kept apart from the writing; they are now lines of the page.
  next.notes = next.notes.map((n) => {
    const { checks, ...rest } = n as Note & { checks?: { text: string; done: boolean }[] }
    if (!checks) return n
    return { ...rest, body: [rest.body, ...checks.map((c) => `[${c.done ? 'x' : ' '}] ${c.text}`)].filter(Boolean).join('\n') }
  })
  // Untouched example goals are swapped for the fuller set.
  if (next.goals.some((g) => g.sample && !g.category)) next.goals = [...next.goals.filter((g) => !g.sample), ...base.goals]
  // Fill the shelves for anyone still on the example books.
  if (next.books.some((b) => b.sample)) next.books = [...next.books, ...base.books.filter((b) => !next.books.some((x) => x.id === b.id))]
  next.books = next.books.map((b) => (b.sample && !b.author ? { ...b, author: base.books.find((x) => x.id === b.id)?.author ?? '' } : b))
  // Earlier builds seeded two example wishes; the board holds three.
  const third = base.visions[2]
  if (next.visions.some((v) => v.sample) && !next.visions.some((v) => v.id === third.id)) next.visions = [...next.visions, third]
  return next
}

export const live = <T extends Item>(items: T[]) => items.filter((i) => !i.deleted)

export const lastDays = (today: string, n: number) => Array.from({ length: n }, (_, i) => addDays(today, i - n + 1))

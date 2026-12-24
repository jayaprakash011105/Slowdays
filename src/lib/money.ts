import type { Money, State } from './state'

export const SPENDING = [
  { id: 'food', icon: '🥕', label: 'Food', color: '#c97560', words: /grocer|food|lunch|dinner|breakfast|coffee|tea|snack|swiggy|zomato|restaurant|cafe|milk|vegetable|fruit/i },
  { id: 'travel', icon: '✈️', label: 'Travel', color: '#5b8fb9', words: /uber|ola|auto|bus|train|flight|metro|fuel|petrol|diesel|cab|taxi|parking/i },
  { id: 'home', icon: '🏠', label: 'Home', color: '#a98a6a', words: /rent|electric|water bill|gas|furniture|maid|repair/i },
  { id: 'bills', icon: '🧾', label: 'Bills', color: '#7a7fc4', words: /bill|wifi|internet|recharge|emi|insurance|subscription|netflix|spotify|phone|tax/i },
  { id: 'shopping', icon: '🛍️', label: 'Shopping', color: '#b4739f', words: /shop|amazon|flipkart|cloth|shoe|shirt|dress|gift/i },
  { id: 'health', icon: '💊', label: 'Health', color: '#6f9a7a', words: /doctor|medicine|pharmacy|gym|dentist|hospital|medical/i },
  { id: 'fun', icon: '🎟️', label: 'Fun', color: '#c99a32', words: /movie|game|party|trip|book|concert|outing/i },
  { id: 'other', icon: '✨', label: 'Other', color: '#9b9085', words: /$^/ },
]

export type Category = (typeof SPENDING)[number]

/** Further ideas offered in the Add category list. */
export const SUGGESTIONS = [
  ...SPENDING,
  { id: 'education', icon: '📚', label: 'Education', color: '#4f7f8f' },
  { id: 'gifts', icon: '🎁', label: 'Gifts', color: '#c2607a' },
  { id: 'pets', icon: '🐾', label: 'Pets', color: '#8f7a55' },
  { id: 'care', icon: '💇', label: 'Personal care', color: '#9a6fb0' },
  { id: 'family', icon: '👪', label: 'Family', color: '#d08a4e' },
  { id: 'investing', icon: '📈', label: 'Investing', color: '#3f8a6a' },
  { id: 'dining', icon: '🍽️', label: 'Eating out', color: '#c0684a' },
  { id: 'coffee', icon: '☕', label: 'Coffee', color: '#8d6248' },
  { id: 'rent', icon: '🔑', label: 'Rent', color: '#9c7b58' },
  { id: 'utilities', icon: '💡', label: 'Utilities', color: '#b8932f' },
  { id: 'fuel', icon: '⛽', label: 'Fuel', color: '#46788f' },
  { id: 'subscriptions', icon: '📺', label: 'Subscriptions', color: '#6c6fb8' },
  { id: 'clothes', icon: '👕', label: 'Clothes', color: '#a8628f' },
  { id: 'electronics', icon: '💻', label: 'Electronics', color: '#5f7183' },
  { id: 'kids', icon: '🧸', label: 'Kids', color: '#c4823f' },
  { id: 'donations', icon: '🤝', label: 'Donations', color: '#5e8f74' },
]

/** Where spending goes when its category was deleted and there is no Other. */
const UNSORTED: Category = { id: 'unsorted', icon: '✨', label: 'Uncategorised', color: '#9b9085', words: /$^/ }

/** The kept categories, ready for guessing, with the catch-all one last. */
export function categoriesWith(kept: State['spending']): Category[] {
  const all = kept.map((c) => ({
    ...c,
    words: SPENDING.find((s) => s.id === c.id)?.words ?? new RegExp(c.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
  }))
  return [...all.filter((c) => c.id !== 'other'), all.find((c) => c.id === 'other') ?? UNSORTED]
}

/** The chosen category, or one guessed from the title. */
export const categoryOf = (m: Pick<Money, 'title' | 'category'>, categories: Category[] = SPENDING) =>
  categories.find((c) => c.id === m.category) ?? categories.find((c) => c.words.test(m.title)) ?? categories[categories.length - 1]

export const rupees = (n: number) => `${n < 0 ? '−' : ''}₹${Math.abs(Math.round(n * 100) / 100).toLocaleString('en-IN')}`

export function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + by, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export const daysIn = (month: string) => new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate()

/** Totals for one month: what came in, what went out, and the spending on each of its days. */
export function monthOf(entries: Money[], month: string, categories: Category[] = SPENDING) {
  const list = entries.filter((m) => m.day.startsWith(month))
  const days = Array<number>(daysIn(month)).fill(0)
  let spent = 0
  let earned = 0
  for (const m of list) {
    if (m.income) earned += m.amount
    else { spent += m.amount; days[Number(m.day.slice(8)) - 1] += m.amount }
  }
  const byCategory = categories.map((c) => ({ ...c, total: list.filter((m) => !m.income && categoryOf(m, categories).id === c.id).reduce((a, m) => a + m.amount, 0) }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total)
  return { list, days, spent, earned, byCategory }
}

/** What can be spent each remaining day, today included, to stay inside the budget. */
export function perDayLeft(budget: number, spent: number, today: string): number {
  const remaining = daysIn(today.slice(0, 7)) - Number(today.slice(8)) + 1
  return Math.max(0, Math.floor((budget - spent) / remaining))
}

const USUAL = [['Tea', 20], ['Lunch', 150], ['Auto', 80], ['Groceries', 500], ['Recharge', 299]] as const

/** The spends typed most often, topped up with everyday ones until there are five. */
export function usuals(entries: Money[]): { title: string; amount: number }[] {
  const seen = new Map<string, { title: string; amount: number; times: number }>()
  for (const m of entries.filter((x) => !x.income && !x.billId)) {
    const key = `${m.title.toLowerCase()} ${m.amount}`
    seen.set(key, { title: m.title, amount: m.amount, times: (seen.get(key)?.times ?? 0) + 1 })
  }
  const often = [...seen.values()].filter((x) => x.times > 1).sort((a, b) => b.times - a.times)
  const names = new Set(often.map((x) => x.title.toLowerCase()))
  return [...often, ...USUAL.filter(([t]) => !names.has(t.toLowerCase())).map(([title, amount]) => ({ title, amount }))]
    .slice(0, 5)
    .map(({ title, amount }) => ({ title, amount }))
}

/** The day a monthly bill falls on in a given month; short months pull it in. */
export const dueDate = (dueDay: number, month: string) => `${month}-${String(Math.min(daysIn(month), Math.max(1, dueDay))).padStart(2, '0')}`

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000)

/** Spending in each of the months ending with the given one. */
export const trend = (entries: Money[], month: string, count = 6) =>
  Array.from({ length: count }, (_, i) => shiftMonth(month, i - count + 1)).map((m) => ({ month: m, spent: monthOf(entries, m).spent }))

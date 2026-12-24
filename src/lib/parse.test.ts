import { describe, expect, it } from 'vitest'
import { parseQuick } from './parse'
import { migrate } from './state'

const tue = new Date(2026, 11, 22, 10)

describe('parseQuick', () => {
  it('files an event on the next named day', () => {
    expect(parseQuick('dentist friday 3pm', tue)).toEqual({ type: 'event', title: 'dentist', day: '2026-12-25', time: '15:00' })
  })
  it('files spending and water', () => {
    expect(parseQuick('groceries ₹1,420', tue)).toMatchObject({ type: 'money', title: 'groceries', amount: 1420 })
    expect(parseQuick('drank 2 glasses of water', tue)).toEqual({ type: 'water', litres: 0.5 })
    expect(parseQuick('500 ml water', tue)).toEqual({ type: 'water', litres: 0.5 })
    expect(parseQuick('drank 1.5 litres of water', tue)).toEqual({ type: 'water', litres: 1.5 })
  })
  it('treats the rest as a task', () => {
    expect(parseQuick('renew passport tomorrow', tue)).toEqual({ type: 'task', title: 'renew passport', day: '2026-12-23' })
  })
})

describe('migrate', () => {
  const habit = (id: string, updatedAt: number) => ({ id, name: id, updatedAt }) as never

  it('starts a new planner with only the spending categories', () => {
    const s = migrate({})
    for (const list of [s.habits, s.tasks, s.events, s.books, s.goals, s.visions, s.notebooks, s.notes, s.money, s.bills]) expect(list).toEqual([])
    expect(s).toMatchObject({ name: '', budget: 0, readingGoal: 0, countdown: { title: '', date: '' } })
    expect(s.spending).toHaveLength(8)
  })
  it('never leaves a planner with no categories to choose from', () => {
    expect(migrate({ spending: [], stamps: { spending: 99_000 } }).spending).toHaveLength(8)
  })
  it('gives a returning account back what it had', () => {
    const saved = { readingGoal: 12, countdown: { title: 'Trip', date: '2027-03-01' }, spending: [{ id: 'food', label: 'Food', icon: 'x', color: '#000' }] }
    expect(migrate(saved)).toMatchObject(saved)
  })
  it('clears the old starters but keeps whatever was used', () => {
    const s = migrate({
      habits: [habit('untouched', 0), habit('ticked', 0), habit('edited', 5)],
      logs: { d: { ticked: { value: 1, updatedAt: 1 } } },
      tasks: [{ id: 'sample-t0', updatedAt: 0, sample: true } as never, { id: 'mine', updatedAt: 3 } as never],
      notebooks: [{ id: 'nb-ideas', updatedAt: 0 } as never, { id: 'nb-lists', updatedAt: 0 } as never],
      notes: [{ id: 'n', book: 'nb-lists', updatedAt: 2, body: '' } as never],
      budget: 30000,
    })
    expect(s.habits.map((h) => h.id)).toEqual(['ticked', 'edited'])
    expect(s.tasks.map((t) => t.id)).toEqual(['mine'])
    expect(s.notebooks.map((b) => b.id)).toEqual(['nb-lists'])
    expect(s.budget).toBe(0)
    expect(migrate({ budget: 30000, stamps: { budget: 1 } }).budget).toBe(30000)
  })
  it('turns glasses of water into litres, keeping finished days finished', () => {
    const habits = [{ id: 'water', name: 'Drink water', icon: 'water', unit: 'glasses', target: 8, updatedAt: 1 }] as never
    const logs = { a: { water: { value: 8, updatedAt: 1 } }, b: { water: { value: 4, updatedAt: 1 } } }
    const next = migrate({ habits, logs })
    expect(next.habits[0]).toMatchObject({ unit: 'L', target: 3.5 })
    expect(next.logs.a.water.value).toBe(3.5)
    expect(next.logs.b.water.value).toBe(1.75)
    expect(migrate(next).logs.a.water.value).toBe(3.5)
  })
})

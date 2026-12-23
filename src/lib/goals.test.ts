import { expect, test } from 'vitest'
import { amount, crossed, move, progressOf } from './goals'

const habits = [{ id: 'm', name: 'Meditate', icon: 'mind', color: '', kind: 'timer' as const, target: 10, unit: 'min', createdAt: '2026-12-01', updatedAt: 0 }]
const logs = { '2026-12-01': { m: { value: 10, updatedAt: 0 } }, '2026-12-20': { m: { value: 20, updatedAt: 0 } }, '2026-12-21': { m: { value: 4, updatedAt: 0 } } }
const s = { habits, logs, books: [] }
const g = { id: 'a', title: 'Meditate', unit: 'sessions', current: 2, target: 10, habitId: 'm', since: '2026-12-10', updatedAt: 0 }

test('a linked goal counts finished days since it started, plus what was added by hand', () => {
  expect(progressOf(g, s).current).toBe(3)
  expect(progressOf({ ...g, unit: 'hours', current: 0 }, s).current).toBe(0.4)
})

test('milestone goals move by ticked steps', () => {
  const steps = [{ id: '1', title: 'a', done: true }, { id: '2', title: 'b', done: false }]
  expect(progressOf({ ...g, kind: 'steps', steps }, s).share).toBe(0.5)
  expect(progressOf({ ...g, kind: 'steps', steps: [] }, s).share).toBe(0)
})

test('quarter marks and money', () => {
  expect(crossed(0.2, 0.55)).toEqual([0.5, 0.25])
  expect(amount(100000, '₹')).toBe('₹1,00,000')
})

test('milestones can be moved up or down', () => {
  expect(move(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b'])
  expect(move(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c'])
})

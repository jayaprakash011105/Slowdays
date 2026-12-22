import { describe, expect, it } from 'vitest'
import { addDays, dayKey } from './dates'
import { Habit, Logs, streakFor, totalXp } from './habits'

const habit: Habit = {
  id: 'a', name: 'A', icon: 'sparkles', color: '#000', kind: 'check', target: 1, unit: '',
  createdAt: '2027-01-01', updatedAt: 0,
}
const logsFor = (...offsets: number[]): Logs =>
  Object.fromEntries(offsets.map((n) => [addDays('2027-01-01', n), { a: { value: 1, updatedAt: 0 } }]))
const day = (n: number) => addDays('2027-01-01', n)

describe('dates', () => {
  it('uses local days and crosses month and year ends', () => {
    expect(dayKey(new Date(2027, 0, 1, 23, 59))).toBe('2027-01-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28')
  })
})

describe('streakFor', () => {
  it('does not count an unfinished today as a miss', () => {
    expect(streakFor(habit, logsFor(0, 1), day(2)).streak).toBe(2)
  })
  it('breaks on a missed day with nothing saved', () => {
    expect(streakFor(habit, logsFor(0, 1, 3), day(3)).streak).toBe(1)
  })
  it('spends a day off earned after 7 days', () => {
    expect(streakFor(habit, logsFor(0, 1, 2, 3, 4, 5, 6, 8), day(8))).toEqual({ streak: 8, daysOff: 0 })
  })
})

describe('totalXp', () => {
  it('adds 10 per finished check', () => {
    expect(totalXp([habit], logsFor(0, 1, 2))).toBe(30)
  })
})

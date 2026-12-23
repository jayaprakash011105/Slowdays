import { expect, test } from 'vitest'
import { addMonths, isEventDone, monthDays, occursOn, toggleDone, place, weekDays } from './calendar'

const ev = (id: string, time: string, end?: string, repeat?: 'daily' | 'weekdays' | 'weekly') => ({ id, title: id, day: '2026-12-21', time, end, repeat, updatedAt: 0 })

test('repeats start on their first day and follow their pattern', () => {
  expect(occursOn(ev('a', '09:00', undefined, 'weekly'), '2026-12-28')).toBe(true)
  expect(occursOn(ev('a', '09:00', undefined, 'weekly'), '2026-12-14')).toBe(false)
  expect(occursOn(ev('a', '09:00', undefined, 'weekdays'), '2026-12-26')).toBe(false)
  expect(occursOn(ev('a', '09:00', undefined, 'daily'), '2027-01-01')).toBe(true)
})

test('only overlapping events share the width', () => {
  const [a, b, c] = place([ev('a', '09:00', '10:00'), ev('b', '09:30', '10:30'), ev('c', '11:00')])
  expect([a.lane, a.lanes, b.lane, b.lanes]).toEqual([0, 2, 1, 2])
  expect([c.lane, c.lanes, c.to]).toEqual([0, 1, 720])
})

test('weeks start on Monday and months are whole weeks', () => {
  expect(weekDays('2026-12-22')[0]).toBe('2026-12-21')
  const days = monthDays('2026-12-22')
  expect([days[0], days.at(-1), days.length]).toEqual(['2026-11-30', '2027-01-03', 35])
  expect(addMonths('2027-01-31', 1)).toBe('2027-02-28')
})

test('ticking a repeat only finishes that day', () => {
  const done = toggleDone(ev('a', '09:00', undefined, 'daily'), '2026-12-22')
  expect([isEventDone(done, '2026-12-22'), isEventDone(done, '2026-12-23')]).toEqual([true, false])
  expect(isEventDone(toggleDone(done, '2026-12-22'), '2026-12-22')).toBe(false)
})

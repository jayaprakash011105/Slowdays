import { expect, test } from 'vitest'
import { checkedIn, entryDays, streak } from './journal'

const s = {
  mood: { '2026-12-20': { face: 0 }, '2026-12-21': { energy: 40 } },
  journal: { '2026-12-22': { good: ['', 'tea', ''], mind: '', updatedAt: 1 }, '2026-12-19': { good: ['', '', ''], mind: '  ', updatedAt: 1 } },
}

test('a face or some writing checks a day in; energy or blank text alone does not', () => {
  expect(entryDays(s)).toEqual(['2026-12-22', '2026-12-20'])
  expect(checkedIn(s, '2026-12-21')).toBe(false)
})

test('a streak survives until today is over, then needs yesterday', () => {
  expect(streak(s, '2026-12-23')).toBe(1)
  expect(streak(s, '2026-12-24')).toBe(0)
})

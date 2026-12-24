import { expect, test } from 'vitest'
import { categoryOf, dueDate, monthOf, perDayLeft, shiftMonth, trend, usuals, categoriesWith } from './money'

const entry = (title: string, amount: number, day: string, extra = {}) => ({ id: title, updatedAt: 0, title, amount, day, ...extra })

test('a category is guessed from the title unless one was chosen', () => {
  expect(categoryOf({ title: 'Groceries' }).id).toBe('food')
  expect(categoryOf({ title: 'Groceries', category: 'home' }).id).toBe('home')
  expect(categoryOf({ title: 'Something' }).id).toBe('other')
})

test('a month keeps income apart from spending', () => {
  const m = monthOf([entry('lunch', 200, '2027-01-02'), entry('salary', 5000, '2027-01-01', { income: true }), entry('old', 9, '2026-12-31')], '2027-01')
  expect([m.spent, m.earned, m.days[1], m.days.length]).toEqual([200, 5000, 200, 31])
  expect(m.byCategory.map((c) => c.id)).toEqual(['food'])
})

test('the daily allowance covers the days still left', () => {
  expect(perDayLeft(3100, 0, '2027-01-01')).toBe(100)
  expect(perDayLeft(3100, 4000, '2027-01-20')).toBe(0)
  expect(shiftMonth('2027-01', -1)).toBe('2026-12')
})

test('repeated spends come first among the usual ones', () => {
  const list = usuals([entry('Coffee', 40, '2027-01-01'), { ...entry('Coffee', 40, '2027-01-02'), id: 'c2' }, entry('once', 9, '2027-01-03')])
  expect(list[0]).toEqual({ title: 'Coffee', amount: 40 })
  expect(list).toHaveLength(5)
  expect(usuals([])).toHaveLength(5)
})

test('bills fit short months, and the trend ends on the chosen month', () => {
  expect(dueDate(31, '2027-02')).toBe('2027-02-28')
  expect(trend([entry('x', 50, '2026-12-05')], '2027-01', 3).map((t) => t.spent)).toEqual([0, 50, 0])
})

test('deleted categories fall to Other, or to Uncategorised without it', () => {
  const pets = { id: 'pets', label: 'C++ pets (', icon: '🐾', color: '#000' }
  const other = { id: 'other', label: 'Other', icon: '✨', color: '#999' }
  expect(categoriesWith([other, pets]).map((c) => c.id)).toEqual(['pets', 'other'])
  expect(categoryOf({ title: 'tea', category: 'food' }, categoriesWith([pets])).label).toBe('Uncategorised')
})

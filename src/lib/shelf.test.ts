import { expect, test } from 'vitest'
import { spineAt } from './shelf'

test('closed spines are picked by their slot', () => {
  expect([spineAt(10, -1, 5, 3), spineAt(50, -1, 5, 3), spineAt(-4, -1, 5, 3), spineAt(400, -1, 5, 3)]).toEqual([0, 1, -1, -1])
})

test('the turned-out book keeps the pointer across its whole width, and later books sit further along', () => {
  expect([spineAt(44, 1, 5, 3), spineAt(180, 1, 5, 3)]).toEqual([1, 1])
  expect(spineAt(190, 1, 5, 3)).toBe(2)
  expect(spineAt(10, 1, 5, 3)).toBe(0)
})

import { expect, test } from 'vitest'
import { finishedIn, pace, statusOf, withPage } from './books'
import { Book } from './state'

const book = (extra: Partial<Book> = {}): Book => ({ id: 'b', updatedAt: 0, title: 'T', author: 'A', page: 0, pages: 100, color: '#000', ...extra })

test('turning pages starts a wished-for book and records when it was finished', () => {
  const wish = book({ want: true })
  expect(statusOf(wish)).toBe('want')
  expect(statusOf(withPage(wish, 5, '2027-02-01'))).toBe('reading')
  const done = withPage(wish, 500, '2027-02-01')
  expect([done.page, done.finishedOn, statusOf(done)]).toEqual([100, '2027-02-01', 'finished'])
  expect(withPage(done, 90, '2027-02-02').finishedOn).toBeUndefined()
})

test('only books finished in the year count towards it', () => {
  const books = [book({ page: 100, finishedOn: '2026-12-30' }), book({ page: 100, finishedOn: '2027-01-02' }), book()]
  expect(finishedIn(books, '2027')).toHaveLength(1)
})

test('pace compares with an even spread over the year', () => {
  expect(pace(12, 24, '2027-07-02')).toBe(0)
  expect(pace(2, 24, '2027-12-31')).toBe(-22)
})

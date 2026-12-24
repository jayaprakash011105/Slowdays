import { describe, expect, it } from 'vitest'
import { leftovers, resetStreak, reviewWeek, weekStats } from './reset'
import { fresh } from './state'

const week = (claimed = true) => ({ well: '', wait: '', next: '', sealed: true, claimed })

describe('Sunday reset', () => {
  it('keeps Monday and Tuesday on the week before until it is sealed', () => {
    expect(reviewWeek('2026-12-27', {})).toBe('2026-12-21')
    expect(reviewWeek('2026-12-28', {})).toBe('2026-12-21')
    expect(reviewWeek('2026-12-28', { '2026-12-21': week() })).toBe('2026-12-28')
    expect(reviewWeek('2026-12-30', {})).toBe('2026-12-28')
  })

  it('counts claimed weeks in a row', () => {
    const review = { '2026-12-07': week(), '2026-12-14': week() }
    expect(resetStreak(review, '2026-12-21')).toBe(2)
    expect(resetStreak({ ...review, '2026-12-21': week() }, '2026-12-21')).toBe(3)
    expect(resetStreak({ '2026-12-07': week() }, '2026-12-21')).toBe(0)
  })

  it('lists unfinished dated tasks up to the end of the week', () => {
    const task = (id: string, day: string, done = false) => ({ id, updatedAt: 0, title: id, day, done })
    const found = leftovers([task('next', '2026-12-28'), task('sun', '2026-12-27'), task('old', '2026-12-01'), task('some', ''), task('did', '2026-12-22', true)], '2026-12-21')
    expect(found.map((t) => t.id)).toEqual(['old', 'sun'])
  })

  it('works out the week so far', () => {
    const s = fresh()
    s.habits = [{ id: 'a', name: 'Walk', icon: 'walk', color: '#000000', kind: 'check', target: 1, unit: '', createdAt: '2026-12-21', updatedAt: 1 }]
    s.logs = { '2026-12-21': { a: { value: 1, updatedAt: 0 } } }
    s.money = [{ id: 'm', updatedAt: 0, title: 'x', amount: 40, day: '2026-12-22' }]
    const stats = weekStats(s, '2026-12-21', '2026-12-22')
    expect(stats.kept).toBe(50)
    expect(stats.spent).toBe(40)
    expect(stats.days[0].share).toBe(1)
  })
})

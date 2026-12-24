import { describe, expect, it } from 'vitest'
import { fresh, State } from './state'
import { arrive, merge, same, stamp, withoutSamples } from './sync'

const task = (id: string, updatedAt: number, title = id, extra = {}) => ({ id, updatedAt, title, day: '', done: false, ...extra })
const planner = (over: Partial<State>): State => ({ ...fresh(), tasks: [], ...over })

describe('sync', () => {
  it('keeps changes made to different records, and the newer of the same one', () => {
    const laptop = planner({ tasks: [task('a', 2, 'laptop'), task('b', 1)] })
    const phone = planner({ tasks: [task('a', 1, 'phone'), task('c', 1)] })
    expect(merge(laptop, phone).tasks.map((t) => t.title)).toEqual(['laptop', 'b', 'c'])
  })

  it('does not bring back something deleted on the other device', () => {
    const gone = planner({ tasks: [task('a', 5, 'a', { deleted: true })] })
    expect(merge(planner({ tasks: [task('a', 1)] }), gone).tasks[0].deleted).toBe(true)
  })

  it('stamps settings and daily entries so the newer one wins', () => {
    const start = planner({})
    const laptop = stamp(start, { ...start, word: 'calm', sleep: { '2026-12-24': 7 } }, 100)
    const phone = stamp(start, { ...start, name: 'J', sleep: { '2026-12-23': 8 } }, 200)
    const both = merge(laptop, phone)
    expect(both.word).toBe('calm')
    expect(both.name).toBe('J')
    expect(both.sleep).toEqual({ '2026-12-23': 8, '2026-12-24': 7 })
  })

  it('keeps a removed limit removed', () => {
    const start = planner({ limits: { food: 500 } })
    const removed = stamp(start, { ...start, limits: {} }, 100)
    expect(merge(start, removed).limits).toEqual({})
    expect(merge(removed, start).limits).toEqual({})
  })

  it('takes the newer habit log', () => {
    const log = (value: number, updatedAt: number) => planner({ logs: { d: { water: { value, updatedAt } } } })
    expect(merge(log(2, 9), log(1, 3)).logs.d.water.value).toBe(2)
  })

  it('leaves examples behind when a new device joins', () => {
    expect(withoutSamples(fresh()).tasks).toEqual([])
  })

  it('never carries one account into another', () => {
    const local = planner({ tasks: [task('mine', 9)] })
    const theirs = planner({ tasks: [task('yours', 1)] })
    expect(arrive(local, theirs, 'a', 'b').tasks.map((t) => t.id)).toEqual(['yours'])
    expect(arrive(local, null, 'a', 'b').tasks.map((t) => t.id)).not.toContain('mine')
    expect(arrive(local, theirs, 'b', 'b').tasks.map((t) => t.id)).toEqual(['mine', 'yours'])
    expect(arrive(local, null, null, 'b')).toBe(local)
  })

  it('compares without caring about key order', () => {
    expect(same({ a: 1, b: [2], c: undefined }, { b: [2], a: 1 })).toBe(true)
    expect(same({ a: 1 }, { a: 2 })).toBe(false)
  })
})

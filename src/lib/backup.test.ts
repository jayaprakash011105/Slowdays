import { describe, expect, it } from 'vitest'
import { restore } from './backup'
import { fresh, State } from './state'

const task = (id: string, updatedAt: number, extra = {}) => ({ id, updatedAt, title: id, day: '', done: false, ...extra })
const planner = (over: Partial<State>): State => ({ ...fresh(), ...over })

describe('restore', () => {
  it('brings back deleted records and keeps newer ones', () => {
    const file = JSON.stringify(planner({ name: 'Asha', tasks: [task('a', 1)] }))
    const now = planner({ tasks: [task('a', 5, { deleted: true }), task('b', 6)] })
    const next = restore(now, file, 10)
    expect(next.tasks).toEqual([task('a', 10), task('b', 6)])
    expect(next.name).toBe('Asha')
  })
  it('refuses a file that is not a backup', () => {
    expect(() => restore(fresh(), '{"a":1}', 1)).toThrow()
    expect(() => restore(fresh(), 'hello', 1)).toThrow()
  })
})

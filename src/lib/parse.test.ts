import { describe, expect, it } from 'vitest'
import { parseQuick } from './parse'
import { migrate } from './state'

const tue = new Date(2026, 11, 22, 10)

describe('parseQuick', () => {
  it('files an event on the next named day', () => {
    expect(parseQuick('dentist friday 3pm', tue)).toEqual({ type: 'event', title: 'dentist', day: '2026-12-25', time: '15:00' })
  })
  it('files spending and water', () => {
    expect(parseQuick('groceries ₹1,420', tue)).toMatchObject({ type: 'money', title: 'groceries', amount: 1420 })
    expect(parseQuick('drank 2 glasses of water', tue)).toEqual({ type: 'water', litres: 0.5 })
    expect(parseQuick('500 ml water', tue)).toEqual({ type: 'water', litres: 0.5 })
    expect(parseQuick('drank 1.5 litres of water', tue)).toEqual({ type: 'water', litres: 1.5 })
  })
  it('treats the rest as a task', () => {
    expect(parseQuick('renew passport tomorrow', tue)).toEqual({ type: 'task', title: 'renew passport', day: '2026-12-23' })
  })
})

describe('migrate', () => {
  it('keeps stage 1 data and adds the new habits once', () => {
    const old = { version: 1 as const, name: 'JAI', habits: [{ id: 'water', name: 'My water' } as never], logs: {}, timer: null }
    const next = migrate(old)
    expect(next.name).toBe('JAI')
    expect(next.habits[0].name).toBe('My water')
    expect(next.habits).toHaveLength(14)
    expect(migrate(next).habits).toHaveLength(14)
  })
  it('turns glasses of water into litres, keeping finished days finished', () => {
    const habits = [{ id: 'water', name: 'Drink water', icon: 'water', unit: 'glasses', target: 8, updatedAt: 0 }] as never
    const logs = { a: { water: { value: 8, updatedAt: 1 } }, b: { water: { value: 4, updatedAt: 1 } } }
    const next = migrate({ habits, logs, tasks: [] })
    expect(next.habits[0]).toMatchObject({ unit: 'L', target: 3.5 })
    expect(next.logs.a.water.value).toBe(3.5)
    expect(next.logs.b.water.value).toBe(1.75)
    expect(migrate(next).logs.a.water.value).toBe(3.5)
  })
  it('renames only untouched stage 1 starters', () => {
    const h = (updatedAt: number) => ({ id: 'move', name: 'Move your body', updatedAt, createdAt: '2026-12-22' }) as never
    expect(migrate({ habits: [h(0)], tasks: [] }).habits[0].name).toBe('Gym / workout')
    expect(migrate({ habits: [h(5)], tasks: [] }).habits[0].name).toBe('Move your body')
  })
})

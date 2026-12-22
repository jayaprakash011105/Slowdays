import { addDays } from './dates'

export type Kind = 'check' | 'count' | 'timer'

export interface Habit {
  id: string
  name: string
  icon: string
  color: string
  kind: Kind
  /** 1 for a check, a count, or minutes for a timer. */
  target: number
  unit: string
  createdAt: string
  updatedAt: number
  deleted?: boolean
}

/** day -> habit id -> entry. updatedAt lets a later sync pick the newest edit. */
export type Logs = Record<string, Record<string, { value: number; updatedAt: number }>>

export const valueOn = (logs: Logs, id: string, day: string) => logs[day]?.[id]?.value ?? 0

export const isDone = (h: Habit, logs: Logs, day: string) => valueOn(logs, h.id, day) >= h.target

export const xpFor = (h: Habit) => (h.kind === 'timer' ? 20 : 10)

const MAX_DAYS_OFF = 3

/**
 * Every 7 days you show up earns one day off (up to 3). A missed day spends one
 * instead of breaking the streak. Today never counts as missed: it is not over.
 */
export function streakFor(h: Habit, logs: Logs, today: string) {
  const logged = Object.keys(logs).filter((d) => logs[d][h.id]).sort()
  let day = logged[0] && logged[0] < h.createdAt ? logged[0] : h.createdAt
  let streak = 0
  let shown = 0
  let daysOff = 0
  for (; day <= today; day = addDays(day, 1)) {
    if (isDone(h, logs, day)) {
      streak++
      shown++
      if (shown % 7 === 0) daysOff = Math.min(MAX_DAYS_OFF, daysOff + 1)
    } else if (day < today && streak > 0) {
      if (daysOff > 0) daysOff--
      else {
        streak = 0
        shown = 0
      }
    }
  }
  return { streak, daysOff }
}

export function totalXp(habits: Habit[], logs: Logs): number {
  let xp = 0
  for (const day of Object.keys(logs)) for (const h of habits) if (isDone(h, logs, day)) xp += xpFor(h)
  return xp
}

/** Water is counted in litres: a glass is 250 ml, and the day is capped for safety. */
export const GLASS_L = 0.25
export const WATER_GOAL_L = 3.5
export const WATER_MAX_L = 4
export const isWater = (h: Habit) => h.icon === 'water' && h.unit === 'L'
export const litres = (v: number) => `${+v.toFixed(2)}`

export const XP_PER_LEVEL = 200
export const XP_PER_TASK = 15

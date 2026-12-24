import { addDays, weekStart } from './dates'
import { isDone, valueOn } from './habits'
import { live, State, Task } from './state'

/** A week is known by its Monday. */
export function reviewWeek(today: string, review: State['review']): string {
  const week = weekStart(today)
  const last = addDays(week, -7)
  // Monday and Tuesday still belong to the week before, until it has been sealed.
  return today <= addDays(week, 1) && !review[last]?.sealed ? last : week
}

export function weekStats(s: State, week: string, today: string) {
  const end = addDays(week, 6)
  const inWeek = (day: string) => day >= week && day <= end
  const habits = live(s.habits.map((h) => ({ ...h, sample: false })))
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(week, i)
    // A habit counts from the day it was added, and nothing counts before its day arrives.
    const due = day > today ? [] : habits.filter((h) => h.createdAt <= day || s.logs[day]?.[h.id])
    return { day, due: due.length, done: due.filter((h) => isDone(h, s.logs, day)).length }
  })
  const due = days.reduce((n, d) => n + d.due, 0)
  const read = habits.find((h) => h.icon === 'read')
  return {
    kept: due ? Math.round((days.reduce((n, d) => n + d.done, 0) / due) * 100) : 0,
    tasks: live(s.tasks).filter((t) => t.done && inWeek(t.day)).length,
    pages: read ? days.reduce((n, d) => n + valueOn(s.logs, read.id, d.day), 0) : 0,
    spent: live(s.money).filter((m) => !m.income && inWeek(m.day)).reduce((n, m) => n + m.amount, 0),
    days: days.map((d) => ({ day: d.day, share: d.due ? d.done / d.due : 0 })),
  }
}

/** Unfinished tasks dated in the week or before it. Someday tasks are left alone. */
export const leftovers = (tasks: Task[], week: string) =>
  live(tasks).filter((t) => !t.done && t.day && t.day <= addDays(week, 6)).sort((a, b) => a.day.localeCompare(b.day))

/** Claimed weeks in a row. A week still open does not break the run. */
export function resetStreak(review: State['review'], week: string): number {
  let at = review[week]?.claimed ? week : addDays(week, -7)
  let n = 0
  for (; review[at]?.claimed; at = addDays(at, -7)) n++
  return n
}

export const MILESTONES: [number, string][] = [[1, 'First step'], [4, 'One month'], [8, 'Two months'], [13, 'A season'], [26, 'Half year'], [52, 'A whole year']]

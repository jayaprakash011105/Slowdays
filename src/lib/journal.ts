import { addDays } from './dates'
import type { State } from './state'

export const XP_PER_CHECKIN = 20

type Written = Pick<State, 'mood' | 'journal'>

/** A day counts once you have picked a face or written something. */
export const checkedIn = (s: Written, day: string) => {
  const entry = s.journal[day]
  return s.mood[day]?.face !== undefined || !!entry?.mind.trim() || !!entry?.good.some((g) => g.trim()) || !!entry?.tags?.length
}

/** Every checked-in day, newest first. */
export const entryDays = (s: Written) => [...new Set([...Object.keys(s.mood), ...Object.keys(s.journal)])].filter((d) => checkedIn(s, d)).sort().reverse()

/** Days in a row up to today. An unfinished today does not break it yet. */
export const streak = (s: Written, today: string) => {
  let day = checkedIn(s, today) ? today : addDays(today, -1)
  let n = 0
  for (; checkedIn(s, day); day = addDays(day, -1)) n++
  return n
}

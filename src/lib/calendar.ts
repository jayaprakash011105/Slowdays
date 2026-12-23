import { addDays, dayKey, weekStart } from './dates'
import type { Event } from './state'

export const EVENT_COLORS = ['#96613f', '#5d7896', '#9a5a6e', '#8a713c', '#5f8a6b', '#7a6aa3']

/** Events saved before colours existed get a steady one from their id. */
export const colorOf = (e: Event) => e.color ?? EVENT_COLORS[[...e.id].reduce((n, c) => n + c.charCodeAt(0), 0) % EVENT_COLORS.length]

const weekday = (day: string) => new Date(`${day}T12:00`).getDay()

export function occursOn(e: Event, day: string): boolean {
  if (e.day === day) return true
  if (!e.repeat || day < e.day) return false
  if (e.repeat === 'daily') return true
  if (e.repeat === 'weekdays') return weekday(day) % 6 !== 0
  return weekday(day) === weekday(e.day)
}

/** A repeating event is ticked off one day at a time. */
export const isEventDone = (e: Event, day: string) => !!e.doneDays?.includes(day)
export const toggleDone = (e: Event, day: string): Event => ({
  ...e,
  doneDays: isEventDone(e, day) ? e.doneDays!.filter((d) => d !== day) : [...(e.doneDays ?? []), day],
})

/** Events on one day, all-day ones first, then by start time. */
export const eventsOn = (events: Event[], day: string) => events.filter((e) => occursOn(e, day)).sort((a, b) => a.time.localeCompare(b.time))

export const toMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

export const toTime = (minutes: number) => {
  const m = Math.max(0, Math.min(23 * 60 + 59, Math.round(minutes)))
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

/** An event with no end lasts an hour. */
export const span = (e: Event): [number, number] => {
  const from = toMinutes(e.time)
  const to = e.end ? toMinutes(e.end) : from + 60
  return [from, Math.max(to, from + 15)]
}

export interface Placed { event: Event; from: number; to: number; lane: number; lanes: number }

/** Overlapping events share the column side by side. */
export function place(events: Event[]): Placed[] {
  const sorted = events.filter((e) => e.time).map((event) => {
    const [from, to] = span(event)
    return { event, from, to, lane: 0, lanes: 1 }
  }).sort((a, b) => a.from - b.from || b.to - a.to)
  let group: Placed[] = []
  let ends: number[] = []
  const close = () => group.forEach((p) => (p.lanes = ends.length))
  for (const p of sorted) {
    if (ends.length && p.from >= Math.max(...ends)) {
      close()
      group = []
      ends = []
    }
    const free = ends.findIndex((end) => end <= p.from)
    p.lane = free < 0 ? ends.length : free
    ends[p.lane] = p.to
    group.push(p)
  }
  close()
  return sorted
}

export const weekDays = (day: string) => Array.from({ length: 7 }, (_, i) => addDays(weekStart(day), i))

/** Whole Monday-to-Sunday weeks covering the month. */
export function monthDays(day: string): string[] {
  const first = `${day.slice(0, 7)}-01`
  const start = weekStart(first)
  const next = addMonths(first, 1)
  const days: string[] = []
  for (let d = start; d < next || days.length % 7; d = addDays(d, 1)) days.push(d)
  return days
}

/** The same date in another month, held back to that month's last day. */
export function addMonths(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number)
  const last = new Date(y, m - 1 + n + 1, 0).getDate()
  return dayKey(new Date(y, m - 1 + n, Math.min(d, last)))
}

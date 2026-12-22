import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { addMonths, weekDays } from '../../lib/calendar'
import { addDays } from '../../lib/dates'
import { Store } from '../../lib/store'
import EventForm, { Draft } from './EventForm'
import Month from './Month'
import Plan from './Plan'
import TimeGrid from './TimeGrid'

export type View = 'month' | 'week' | 'day' | 'plan'
const VIEWS: [View, string][] = [['month', 'Month'], ['week', 'Week'], ['day', 'Day'], ['plan', 'Plan']]

const short = (day: string) => new Date(`${day}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

export default function Calendar({ store, today, now, initial }: { store: Store; today: string; now: Date; initial: View }) {
  const [view, setView] = useState<View>(initial)
  const [day, setDay] = useState(today)
  const [draft, setDraft] = useState<Draft | null>(null)
  const week = weekDays(day)
  const step = (n: number) => setDay(view === 'month' ? addMonths(day, n) : addDays(day, view === 'day' ? n : n * 7))
  const openDay = (d: string) => { setDay(d); setView('day') }
  const date = new Date(`${day}T12:00`)
  const title =
    view === 'month' ? date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
    : view === 'day' ? date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
    : `${short(week[0])} – ${short(week[6])}`

  return (
    <div className="calendar">
      <header className="cal-head">
        <h1>{view === 'plan' ? 'Plan my week' : title}{view === 'plan' && <small>{title} · drag tasks between days</small>}</h1>
        <div className="cal-nav">
          <button onClick={() => step(-1)} aria-label="Earlier"><ChevronLeft size={17} /></button>
          <button className="now-button" onClick={() => setDay(today)}>Today</button>
          <button onClick={() => step(1)} aria-label="Later"><ChevronRight size={17} /></button>
        </div>
        <div className="tabs" role="group" aria-label="View">
          {VIEWS.map(([v, label]) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{label}</button>)}
        </div>
        <button className="primary add-event" onClick={() => setDraft({ day, time: '09:00' })}><Plus size={16} /> Event</button>
      </header>
      {view === 'month' && <Month store={store} day={day} today={today} onEdit={setDraft} onDay={openDay} />}
      {(view === 'week' || view === 'day') && <TimeGrid key={view} store={store} days={view === 'day' ? [day] : week} today={today} now={now} onEdit={setDraft} onDay={openDay} />}
      {view === 'plan' && <Plan store={store} days={week} today={today} />}
      {draft && <EventForm store={store} draft={draft} onClose={() => setDraft(null)} />}
    </div>
  )
}

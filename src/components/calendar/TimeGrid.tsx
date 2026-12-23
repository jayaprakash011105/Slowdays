import { useLayoutEffect, useRef } from 'react'
import { colorOf, eventsOn, isEventDone, place, span, toTime } from '../../lib/calendar'
import { isDone } from '../../lib/habits'
import { Event, live } from '../../lib/state'
import { Store } from '../../lib/store'
import { clock } from '../cards/Day'
import { Draft } from './EventForm'
import { EventPill, finishEvent, Tick, TodoPill } from './EventPill'

const HOUR = 52

interface Props { store: Store; days: string[]; today: string; now: Date; onEdit: (d: Draft) => void; onDay: (day: string) => void }

export default function TimeGrid({ store, days, today, now, onEdit, onDay }: Props) {
  const scroll = useRef<HTMLDivElement>(null)
  // Open on the morning rather than at midnight.
  useLayoutEffect(() => {
    scroll.current?.scrollTo({ top: 7 * HOUR - 12 })
  }, [])
  const events = live(store.state.events)
  const tasks = live(store.state.tasks)
  const habits = store.state.habits.filter((h) => !h.deleted)
  const minutesAt = (column: HTMLElement, y: number) => Math.floor(((y - column.getBoundingClientRect().top) / HOUR) * 2) * 30

  const drop = (day: string, column: HTMLElement, data: string, y: number) => {
    if (!data) return
    const { id, grab } = JSON.parse(data) as { id: string; grab: number }
    const event = events.find((x) => x.id === id)
    if (!event) return
    const [from, to] = span(event)
    const start = Math.max(0, Math.min(24 * 60 - (to - from), minutesAt(column, y - grab)))
    store.put('events', { ...event, day, time: toTime(start), end: toTime(start + to - from) })
  }

  return (
    <div className="card grid-view" style={{ '--days': days.length, '--hour': `${HOUR}px` } as React.CSSProperties}>
      <div className="cal-scroll" ref={scroll}>
        <div className="cal-top">
          <div className="cal-row heads">
            <span />
            {days.map((day) => {
              const date = new Date(`${day}T12:00`)
              return (
                <button key={day} className={day === today ? 'is-today' : ''} onClick={() => onDay(day)} aria-label={date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}>
                  <small>{date.toLocaleDateString('en-GB', { weekday: 'short' })}</small>
                  <b>{date.getDate()}</b>
                  <span className="dots">{habits.filter((h) => isDone(h, store.state.logs, day)).slice(0, 6).map((h) => <i key={h.id} style={{ background: h.color }} />)}</span>
                </button>
              )
            })}
          </div>
          <div className="cal-row all-day">
            <span>all day</span>
            {days.map((day) => (
              <div key={day} onClick={(e) => e.target === e.currentTarget && onEdit({ day, time: '', todo: true })}>
                {eventsOn(events, day).filter((e) => !e.time).map((e) => <EventPill key={e.id} store={store} event={e} day={day} onEdit={() => onEdit(e)} />)}
                {tasks.filter((t) => t.day === day).map((t) => <TodoPill key={t.id} store={store} task={t} />)}
              </div>
            ))}
          </div>
        </div>
        <div className="cal-row hours">
          <div className="gutter">{Array.from({ length: 23 }, (_, i) => <span key={i} style={{ top: (i + 1) * HOUR }}>{clock(`${i + 1}:00`)}</span>)}</div>
          {days.map((day) => (
            <div key={day} className={`column ${day === today ? 'is-today' : ''}`}
              onClick={(e) => e.target === e.currentTarget && onEdit({ day, time: toTime(minutesAt(e.currentTarget, e.clientY)) })}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); drop(day, e.currentTarget, e.dataTransfer.getData('text/plain'), e.clientY) }}>
              {place(eventsOn(events, day)).map(({ event, from, to, lane, lanes }) => (
                <div key={event.id} className={`ev block ${to - from < 45 ? 'short' : ''} ${isEventDone(event, day) ? 'done' : ''}`} draggable={!event.repeat}
                  onDragStart={(e) => e.dataTransfer.setData('text/plain', JSON.stringify({ id: event.id, grab: e.clientY - e.currentTarget.getBoundingClientRect().top }))}
                  style={{ '--c': colorOf(event), top: (from / 60) * HOUR, height: ((to - from) / 60) * HOUR - 2, left: `${(lane / lanes) * 100}%`, width: `calc(${100 / lanes}% - 3px)` } as React.CSSProperties}>
                  <button className="open" onClick={() => onEdit(event as Event)}>
                    <b>{event.title}</b>
                    <span>{clock(event.time)} – {clock(toTime(to))}</span>
                  </button>
                  <Tick done={isEventDone(event, day)} title={event.title} onClick={() => finishEvent(store, event, day)} />
                </div>
              ))}
              {day === today && <i className="now-line" style={{ top: ((now.getHours() * 60 + now.getMinutes()) / 60) * HOUR }} />}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

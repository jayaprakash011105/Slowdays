import { colorOf, eventsOn, monthDays } from '../../lib/calendar'
import { live } from '../../lib/state'
import { Store } from '../../lib/store'
import { clock } from '../cards/Day'
import { Draft } from './EventForm'

interface Props { store: Store; day: string; today: string; onEdit: (d: Draft) => void; onDay: (day: string) => void }

export default function Month({ store, day, today, onEdit, onDay }: Props) {
  const events = live(store.state.events)
  const tasks = live(store.state.tasks)
  return (
    <div className="card month-view">
      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <small key={d}>{d}</small>)}
      {monthDays(day).map((d) => {
        const list = eventsOn(events, d)
        const todo = tasks.filter((t) => t.day === d)
        const more = list.length + todo.length - 3
        return (
          <div key={d} className={`${d === today ? 'is-today' : ''} ${d.slice(0, 7) === day.slice(0, 7) ? '' : 'outside'}`} onClick={(e) => e.target === e.currentTarget && onEdit({ day: d, time: '' })}>
            <button className="num" onClick={() => onDay(d)} aria-label={`Open ${d}`}>{Number(d.slice(8))}</button>
            {list.slice(0, 3).map((e) => (
              <button key={e.id} className="ev" style={{ '--c': colorOf(e) } as React.CSSProperties} onClick={() => onEdit(e)} title={e.time ? `${e.title}, ${clock(e.time)}` : e.title}>{e.title}</button>
            ))}
            {todo.slice(0, Math.max(0, 3 - list.length)).map((t) => <button key={t.id} className={`todo ${t.done ? 'done' : ''}`} onClick={() => store.put('tasks', { ...t, done: !t.done })}>{t.title}</button>)}
            {more > 0 && <button className="more" onClick={() => onDay(d)}>+{more} more</button>}
          </div>
        )
      })}
    </div>
  )
}

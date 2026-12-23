import { useState } from 'react'
import { colorOf, EVENT_COLORS, toMinutes, toTime } from '../../lib/calendar'
import { Event, Repeat } from '../../lib/state'
import { Store } from '../../lib/store'
import Modal from '../Modal'
import { DatePick } from '../DateCard'

/** A new event is one without an id yet. */
export type Draft = Partial<Event> & { day: string; time: string; todo?: boolean }

export default function EventForm({ store, draft, onClose }: { store: Store; draft: Draft; onClose: () => void }) {
  const [e, setE] = useState<Draft>(() => ({ title: '', ...draft, todo: undefined, end: draft.end || (draft.time ? toTime(toMinutes(draft.time) + 60) : '') }))
  const [color, setColor] = useState(() => (draft.id ? colorOf(draft as Event) : EVENT_COLORS[0]))
  const set = (p: Partial<Draft>) => setE((x) => ({ ...x, ...p }))
  const allDay = !e.time
  // A new entry can be an event or a to-do to tick off.
  const [todo, setTodo] = useState(!!draft.todo)
  const save = () => {
    const title = e.title?.trim()
    if (!title) return
    if (todo) {
      store.put('tasks', { id: crypto.randomUUID(), title, day: e.day, done: false, updatedAt: 0 })
      return onClose()
    }
    store.put('events', { ...e, id: e.id ?? crypto.randomUUID(), title, color, end: e.time ? e.end : '', repeat: e.repeat || undefined, updatedAt: 0 })
    onClose()
  }
  return (
    <Modal title={e.id ? 'Edit event' : todo ? 'New to-do' : 'New event'} onClose={onClose}>
      <form onSubmit={(ev) => { ev.preventDefault(); save() }}>
        {!e.id && (
          <div className="tabs" role="group" aria-label="What to add">
            <button type="button" aria-pressed={!todo} onClick={() => setTodo(false)}>Event</button>
            <button type="button" aria-pressed={todo} onClick={() => setTodo(true)}>To-do</button>
          </div>
        )}
        <label>What<input value={e.title} onChange={(ev) => set({ title: ev.target.value })} maxLength={80} required autoFocus /></label>
        <div className="date-label">{e.repeat ? 'Starts on' : 'Day'}<DatePick label={e.repeat ? 'Starts on' : 'Day'} value={e.day} onChange={(day) => set({ day })} /></div>
        {todo ? <p className="hint">A to-do is a tick-off item. It also appears in Plan and, for today, in Top 3.</p> : <>
        <label className="check"><input type="checkbox" checked={allDay} onChange={(ev) => set(ev.target.checked ? { time: '', end: '' } : { time: '09:00', end: '10:00' })} />All day</label>
        {!allDay && (
          <div className="row">
            <label>From<input type="time" value={e.time} onChange={(ev) => ev.target.value && set({ time: ev.target.value, end: toTime(toMinutes(ev.target.value) + Math.max(15, toMinutes(e.end || e.time) - toMinutes(e.time))) })} required /></label>
            <label>To<input type="time" value={e.end} min={e.time} onChange={(ev) => set({ end: ev.target.value })} required /></label>
          </div>
        )}
        <label>Repeats
          <select value={e.repeat ?? ''} onChange={(ev) => set({ repeat: (ev.target.value || undefined) as Repeat | undefined })}>
            <option value="">Never</option>
            <option value="daily">Every day</option>
            <option value="weekdays">Monday to Friday</option>
            <option value="weekly">Every week</option>
          </select>
        </label>
        <div className="choices">
          {EVENT_COLORS.map((c) => <button type="button" key={c} className="swatch" style={{ background: c }} aria-label={`Colour ${c}`} aria-pressed={color === c} onClick={() => setColor(c)} />)}
        </div>
        </>}
        {draft.repeat && <p className="hint">Changes and deleting apply to every repeat.</p>}
        <footer>
          {e.id && <button type="button" className="danger" onClick={() => { store.remove('events', e.id!); onClose() }}>Delete</button>}
          <span />
          <button type="button" onClick={onClose}>Cancel</button>
          <button className="primary">Save</button>
        </footer>
      </form>
    </Modal>
  )
}

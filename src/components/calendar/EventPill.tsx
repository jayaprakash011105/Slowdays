import { Check } from 'lucide-react'
import { colorOf, isEventDone, toggleDone } from '../../lib/calendar'
import { Event, Task } from '../../lib/state'
import { Store } from '../../lib/store'
import { toast } from '../Toasts'

export function Tick({ done, title, onClick }: { done: boolean; title: string; onClick: () => void }) {
  return <button className="ev-tick" aria-pressed={done} aria-label={`${done ? 'Not done' : 'Done'}: ${title}`} title={done ? 'Mark as not done' : 'Mark as done'} onClick={onClick}>{done && <Check size={10} strokeWidth={3.5} />}</button>
}

export function finishEvent(store: Store, event: Event, day: string) {
  if (!isEventDone(event, day)) toast('Done', event.title)
  store.put('events', toggleDone(event, day))
}

/** A one-line event for the all-day row and the month. */
export function EventPill({ store, event, day, title, onEdit }: { store: Store; event: Event; day: string; title?: string; onEdit: () => void }) {
  const done = isEventDone(event, day)
  return (
    <span className={`ev pill-row ${done ? 'done' : ''}`} style={{ '--c': colorOf(event) } as React.CSSProperties}>
      <Tick done={done} title={event.title} onClick={() => finishEvent(store, event, day)} />
      <button onClick={onEdit} title={title ?? event.title}>{event.title}</button>
    </span>
  )
}

export function TodoPill({ store, task }: { store: Store; task: Task }) {
  return (
    <span className={`todo pill-row ${task.done ? 'done' : ''}`}>
      <Tick done={task.done} title={task.title} onClick={() => store.put('tasks', { ...task, done: !task.done })} />
      <button onClick={() => store.put('tasks', { ...task, done: !task.done })} title={task.title}>{task.title}</button>
    </span>
  )
}

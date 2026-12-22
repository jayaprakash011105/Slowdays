import { Check, X } from 'lucide-react'
import { useState } from 'react'
import { live, Task } from '../../lib/state'
import { Store } from '../../lib/store'

/** Tasks for the week, dragged between days. "Someday" holds the ones with no day yet. */
export default function Plan({ store, days, today }: { store: Store; days: string[]; today: string }) {
  const tasks = live(store.state.tasks)
  const [over, setOver] = useState<string | null>(null)
  const move = (id: string, day: string) => {
    const t = tasks.find((x) => x.id === id)
    if (t && t.day !== day) store.put('tasks', { ...t, day })
  }
  const column = (day: string) => {
    const list = tasks.filter((t) => t.day === day)
    const date = new Date(`${day}T12:00`)
    const name = day ? date.toLocaleDateString('en-GB', { weekday: 'short' }) : 'Someday'
    return (
      <section key={day || 'someday'} className={`${day === today ? 'is-today' : ''} ${over === day ? 'over' : ''}`} aria-label={name}
        onDragOver={(e) => { e.preventDefault(); setOver(day) }}
        onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(null)}
        onDrop={(e) => { e.preventDefault(); setOver(null); move(e.dataTransfer.getData('text/plain'), day) }}>
        <header><h3>{name}</h3>{day && <b>{date.getDate()}</b>}</header>
        {list.map((t: Task) => (
          <article key={t.id} className={t.done ? 'done' : ''} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', t.id)}>
            <button className="tick" aria-pressed={t.done} aria-label={`${t.done ? 'Undo' : 'Finish'} ${t.title}`} onClick={() => store.put('tasks', { ...t, done: !t.done, day: t.day || today })}>{t.done && <Check size={12} />}</button>
            <span>{t.title}</span>
            <button className="x" aria-label={`Remove ${t.title}`} onClick={() => store.remove('tasks', t.id)}><X size={13} /></button>
          </article>
        ))}
        <form onSubmit={(e) => {
          e.preventDefault()
          const input = e.currentTarget.elements[0] as HTMLInputElement
          const title = input.value.trim()
          if (!title) return
          store.put('tasks', { id: crypto.randomUUID(), title, day, done: false, updatedAt: 0 })
          input.value = ''
        }}>
          <input placeholder="+ Add" aria-label={`New task for ${name}`} maxLength={80} />
        </form>
      </section>
    )
  }
  return <div className="plan-view">{['', ...days].map(column)}</div>
}

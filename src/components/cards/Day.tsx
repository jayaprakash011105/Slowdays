import { GripVertical, Pencil, Plus, Check, X, BatteryMedium } from 'lucide-react'
import { useState } from 'react'
import { eventsOn, isEventDone } from '../../lib/calendar'
import { live } from '../../lib/state'
import { Store } from '../../lib/store'
import { FormModal } from '../Modal'

export const FACES = [
  ['M12 28q8-7 16 0', 'Rough'], ['M13 27q7-4 14 0', 'Low'], ['M13 26h14', 'Okay'], ['M12 24q8 7 16 0', 'Good'], ['M10 22q10 16 20 0Z', 'Great'],
]

export const FaceGradient = () => (
  <svg width="0" height="0" aria-hidden="true">
    <radialGradient id="face-yellow" cx=".4" cy=".3" r=".8"><stop offset="0" stopColor="#ffe97a" /><stop offset="1" stopColor="#f5a623" /></radialGradient>
  </svg>
)

export const Face = ({ mouth }: { mouth: string }) => (
  <svg viewBox="0 0 40 40" aria-hidden="true">
    <circle cx="20" cy="20" r="18" fill="url(#face-yellow)" />
    <ellipse cx="14" cy="16" rx="2.4" ry="3.2" fill="#5b3a12" />
    <ellipse cx="26" cy="16" rx="2.4" ry="3.2" fill="#5b3a12" />
    <path d={mouth} stroke="#5b3a12" strokeWidth="2.4" strokeLinecap="round" fill={mouth.endsWith('Z') ? '#fff' : 'none'} />
  </svg>
)

export function MoodCard({ store, today }: { store: Store; today: string }) {
  const mood = store.state.mood[today] ?? {}
  const set = (p: { face?: number; energy?: number }) => store.patch((s) => ({ mood: { ...s.mood, [today]: { ...s.mood[today], ...p } } }))
  return (
    <section className="card mood">
      <h2>How do you feel?</h2>
      <div className="faces">
        <FaceGradient />
        {FACES.map(([face, label], i) => (
          <button key={label} aria-pressed={mood.face === i} onClick={() => set({ face: i })}><Face mouth={face} />{label}</button>
        ))}
      </div>
      <label><span><BatteryMedium size={15} /> How's your energy?</span><input type="range" min={0} max={100} value={mood.energy ?? 50} onChange={(e) => set({ energy: Number(e.target.value) })} /></label>
    </section>
  )
}

export function TopThree({ store, today }: { store: Store; today: string }) {
  const [draft, setDraft] = useState('')
  // Unfinished tasks carry over from earlier days.
  const tasks = live(store.state.tasks).filter((t) => t.day === today || (!t.done && !!t.day && t.day < today)).slice(0, 3)
  const done = tasks.filter((t) => t.done).length
  const focus = tasks.findIndex((t) => !t.done)
  const [edit, setEdit] = useState<string | null>(null)
  const [drag, setDrag] = useState<string | null>(null)
  const drop = (target: string) =>
    drag && drag !== target && store.patch((s) => {
      const list = [...s.tasks]
      const from = list.findIndex((t) => t.id === drag)
      const to = list.findIndex((t) => t.id === target)
      list.splice(to, 0, ...list.splice(from, 1))
      return { tasks: list }
    })
  return (
    <section className="card top3">
      <header><div><h2>Top 3 today</h2><p>{tasks.length ? `${done} done, ${tasks.length - done} to go` : 'What matters today?'}</p></div><svg className="sunrise" viewBox="0 0 48 30" aria-hidden="true">
        <path d="M13 24a11 11 0 0 1 22 0Z" fill="#f2c14e" />
        <path d="M24 8V3M11 13 7 9M37 13l4-4M6 22H2M46 22h-4" stroke="#f2c14e" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M3 26h42" stroke="#c9a46a" strokeWidth="2.4" strokeLinecap="round" />
      </svg></header>
      <ol>
        {tasks.map((t, i) => (
          <li key={t.id} className={t.done ? 'done' : i === focus ? 'focus' : ''} draggable={edit !== t.id}
            onDragStart={() => setDrag(t.id)} onDragOver={(e) => e.preventDefault()} onDrop={() => drop(t.id)}>
            {edit === t.id ? (
              <input autoFocus defaultValue={t.title} aria-label="Task name" maxLength={80}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                onBlur={(e) => { const title = e.target.value.trim(); if (title && title !== t.title) store.put('tasks', { ...t, title }); setEdit(null) }} />
            ) : (
              <button className="pick" aria-pressed={t.done} onClick={() => store.put('tasks', { ...t, done: !t.done, day: today })}>
                <i>{t.done ? <Check size={16} /> : i + 1}</i><span>{t.title}</span>
              </button>
            )}
            <button className="x" onClick={() => setEdit(t.id)} aria-label={`Edit ${t.title}`}><Pencil size={13} /></button>
            <button className="x" onClick={() => store.remove('tasks', t.id)} aria-label={`Remove ${t.title}`}><X size={14} /></button>
            <GripVertical className="x grip" size={14} />
          </li>
        ))}
      </ol>
      {tasks.length < 3 && (
        <form onSubmit={(e) => { e.preventDefault(); if (!draft.trim()) return; store.put('tasks', { id: crypto.randomUUID(), title: draft.trim(), day: today, done: false, updatedAt: 0 }); setDraft('') }}>
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a task and press Enter" aria-label="New task" maxLength={80} />
        </form>
      )}
    </section>
  )
}

const START = 6
const SPAN = 17 // 6 am to 11 pm
const at = (hour: number) => Math.min(88, Math.max(1, ((hour - START) / SPAN) * 100))
export const clock = (time: string) => {
  const [h, m] = time.split(':').map(Number)
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`
}

export function Schedule({ store, today, now, onOpen }: { store: Store; today: string; now: Date; onOpen: () => void }) {
  const [adding, setAdding] = useState<string | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const events = eventsOn(live(store.state.events), today).filter((e) => e.time)
  const hour = now.getHours() + now.getMinutes() / 60
  const next = events.find((e) => e.time > now.toTimeString().slice(0, 5))
  return (
    <section className="card schedule">
      <header>
        <div><h2>Today's schedule</h2><p>{next ? `Free until ${clock(next.time)}` : events.length ? 'Nothing else today' : 'An open day'}</p></div>
        <button className="open-day" onClick={onOpen}>Open day</button>
        <button className="round" onClick={() => setAdding('09:00')} aria-label="Add event"><Plus size={17} /></button>
      </header>
      <div className="timeline">
        <div className="track" onPointerLeave={() => setHover(null)}
          onPointerMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect()
            setHover((e.target as HTMLElement).closest('.chip') ? null : Math.round(START + ((e.clientX - box.left) / box.width) * SPAN))
          }}
          onClick={(e) => { if (hover !== null && !(e.target as HTMLElement).closest('.chip')) setAdding(`${String(Math.min(23, hover)).padStart(2, '0')}:00`) }}>
          <svg className="sunpath" viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 90Q300-50 600 90" /></svg>
          {Array.from({ length: 40 }, (_, i) => <i key={i} className="star" style={{ left: `${72 + ((i * 41) % 28)}%`, top: `${(i * 23) % 62}%`, width: 1 + (i % 3), height: 1 + (i % 3), animationDelay: `${(i % 9) * 0.4}s` }} />)}
          {hover !== null && <span className="hover-time" style={{ left: `${((hover - START) / SPAN) * 100}%` }}>+ {clock(`${hover % 24}:00`)}</span>}
          <svg viewBox="0 0 600 70" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 30C90 6 190 40 300 26S500 8 600 28v42H0Z" fill="#8dbb8b" /><path d="M0 52C120 34 250 62 380 46S530 40 600 50v20H0Z" fill="#5f9564" />
          </svg>
          {events.map((e, i) => {
            const [h, m] = e.time.split(':').map(Number)
            return (
              <div key={e.id} className={`chip ${isEventDone(e, today) ? 'done' : ''}`} style={{ left: `${at(h + m / 60)}%`, top: `${8 + (i % 3) * 52}px` }}>
                <b>{e.title}</b><span>{clock(e.time)}</span>
                <button onClick={() => store.remove('events', e.id)} aria-label={`Remove ${e.title}`}><X size={12} /></button>
              </div>
            )
          })}
          {hour >= START && hour <= START + SPAN && <div className="now" style={{ left: `${((hour - START) / SPAN) * 100}%`, top: `${20 + 100 * ((hour - START) / SPAN - 0.5) ** 2 * 4 * 0.6}px` }}><i /></div>}
          {[9, 12, 15, 18, 21].map((h) => <span key={h} className="hour" style={{ left: `${((h - START) / SPAN) * 100}%` }}>{h === 12 ? 'Noon' : clock(`${h}:00`)}</span>)}
        </div>
      </div>
      {adding && (
        <FormModal title="New event" fields={[{ name: 'title', label: 'What' }, { name: 'time', label: 'When', type: 'time', value: adding }]} onClose={() => setAdding(null)}
          onSave={(v) => v.title && store.put('events', { id: crypto.randomUUID(), title: v.title, time: v.time, day: today, updatedAt: 0 })} />
      )}
    </section>
  )
}

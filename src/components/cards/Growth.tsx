import { BookOpen, Flame, Leaf, Plus, Snowflake, Target, X } from 'lucide-react'
import { amount, categoryOf, counted, progressOf } from '../../lib/goals'
import { useEffect, useState } from 'react'
import { addDays } from '../../lib/dates'
import { Habit, isDone, Logs } from '../../lib/habits'
import { live } from '../../lib/state'
import { Store } from '../../lib/store'
import { FormModal } from '../Modal'
import { toast } from '../Toasts'
import Tree from '../Tree'
import { FULL_TREE, stageFor } from '../../lib/tree'


export function Orchard({ xp, xpToday, streak, daysOff }: { xp: number; xpToday: number; streak: number; daysOff: number }) {
  const [shake, setShake] = useState(0)
  return (
    <section className="card orchard">
      <header>
        <div><h2>{stageFor(xp)}</h2><p>{xp < FULL_TREE ? `${FULL_TREE - xp} XP to full bloom` : 'Fully grown this week'} · new tree Monday</p></div>
        <span className="badge"><Flame size={13} /> {streak}</span><span className="badge" title="Days off saved"><Snowflake size={13} /> {daysOff}</span>
      </header>
      <button className="tree" onClick={() => setShake(shake + 1)} aria-label="Shake the tree">
        <Tree xp={xp} shake={shake} />
      </button>
      <div className="bar"><b style={{ width: `${Math.min(100, (xp / FULL_TREE) * 100)}%` }} /></div>
      <footer><span>{xp} of {FULL_TREE} XP this week</span><span>{xpToday} earned today</span></footer>
    </section>
  )
}

export function Breathe({ onDone }: { onDone: (minutes: number) => void }) {
  const [minutes, setMinutes] = useState(1)
  const [left, setLeft] = useState<number | null>(null)
  const running = left !== null

  useEffect(() => {
    if (!running) return
    const end = Date.now() + minutes * 60000
    const id = setInterval(() => {
      const s = Math.round((end - Date.now()) / 1000)
      if (s > 0) return setLeft(s)
      clearInterval(id)
      setLeft(null)
      onDone(minutes)
      toast('Well done', `${minutes} quiet ${minutes === 1 ? 'minute' : 'minutes'}`)
    }, 250)
    return () => clearInterval(id)
  }, [running])

  const elapsed = running ? minutes * 60 - left : 0
  return (
    <section className="card breathe">
      <header><h2>Breathe</h2><p>{running ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'A minute is enough'}</p></header>
      <button className={`orb ${running ? 'on' : ''}`} onClick={() => setLeft(running ? null : minutes * 60)} aria-label={running ? 'Stop breathing exercise' : 'Begin breathing exercise'}>
        <div>{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <i key={a} style={{ rotate: `${a}deg` }} />)}</div>
        <span>{!running ? 'Begin' : elapsed % 10 < 4 ? 'Breathe in' : 'Breathe out'}</span>
      </button>
      <div className={`times ${running ? 'dim' : ''}`}>
        {[1, 3, 5, 10].map((m) => <button key={m} disabled={running} aria-pressed={m === minutes} onClick={() => setMinutes(m)}>{m} min</button>)}
      </div>
    </section>
  )
}

const GROUPS = [
  { name: 'Body', color: '#c47b5c', icons: ['water', 'move', 'sleep', 'walk', 'care'] },
  { name: 'Mind', color: '#9678b0', icons: ['mind', 'read', 'write', 'learn'] },
  { name: 'Life', color: '#c2a05a', icons: ['work', 'save', 'call', 'clean'] },
]

export function Balance({ habits, logs, days }: { habits: Habit[]; logs: Logs; days: string[] }) {
  // Share of the last 7 days done, counting each habit only from the day it was created.
  const scores = GROUPS.map((g) => {
    let done = 0
    let due = 0
    for (const h of habits.filter((x) => g.icons.includes(x.icon)))
      for (const d of days) if (d >= h.createdAt) { due++; if (isDone(h, logs, d)) done++ }
    return due ? Math.round((done / due) * 100) : 0
  })
  const total = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
  return (
    <section className="card balance">
      <h2>Life balance</h2>
      <div>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          {GROUPS.map((g, i) => (
            <g key={g.name} fill="none" strokeWidth="9" transform="rotate(-90 60 60)">
              <circle cx="60" cy="60" r={52 - i * 13} stroke={g.color} opacity="0.18" />
              <circle className="arc" cx="60" cy="60" r={52 - i * 13} stroke={g.color} strokeLinecap="round" pathLength="100" strokeDasharray={`${scores[i]} 100`} opacity={scores[i] ? 1 : 0} />
            </g>
          ))}
          <text x="60" y="66" textAnchor="middle">{total}%</text>
        </svg>
        <ul>{GROUPS.map((g, i) => <li key={g.name}><i style={{ background: g.color }} />{g.name}<span>{scores[i]}%</span></li>)}</ul>
      </div>
    </section>
  )
}

const WEEKS = 37

export function Consistency({ habits, logs, today }: { habits: Habit[]; logs: Logs; today: string }) {
  const weekday = (new Date(`${today}T12:00`).getDay() + 6) % 7
  const first = addDays(today, -weekday - (WEEKS - 1) * 7)
  return (
    <section className="card consistency">
      <h2>Consistency, last {WEEKS} weeks</h2>
      <div className="grid">
        {Array.from({ length: WEEKS * 7 }, (_, i) => {
          const d = addDays(first, i)
          const n = habits.filter((h) => isDone(h, logs, d)).length
          const share = habits.length ? n / habits.length : 0
          return <i key={d} title={d <= today ? `${d}: ${n} done` : ''} className={d === today ? 'today' : d > today ? 'future' : ''} style={{ animationDelay: `${Math.floor(i / 7) * 18}ms`, ...(n ? { background: `color-mix(in srgb, var(--heat) ${25 + share * 75}%, var(--empty))` } : {}) }} />
        })}
      </div>
    </section>
  )
}

const uid = () => crypto.randomUUID()

export function GoalsCard({ store, onOpen }: { store: Store; onOpen: () => void }) {
  const [adding, setAdding] = useState(false)
  const goals = live(store.state.goals)
  return (
    <section className="card goals">
      <header><h2>Goals</h2><button className="round" onClick={() => setAdding(true)} aria-label="Add goal"><Plus size={17} /></button><button className="all" onClick={onOpen}>See all</button></header>
      <ul>
        {goals.slice(0, 3).map((g) => {
          const p = progressOf(g, store.state)
          const next = g.kind === 'steps' ? g.steps?.find((x) => !x.done) : undefined
          const addOne = () => {
            if (g.kind === 'steps') { if (next) store.put('goals', { ...g, steps: g.steps!.map((x) => (x.id === next.id ? { ...x, done: true } : x)) }) }
            else store.put('goals', { ...g, current: +(Math.min(g.target, p.current + 1) - counted(g, store.state)).toFixed(1) })
          }
          return (
            <li key={g.id} style={{ '--c': categoryOf(g).color } as React.CSSProperties}>
              <button className="ring-goal" onClick={addOne} disabled={p.share >= 1} aria-label={next ? `Finish ${next.title}` : `Add one to ${g.title}`}>
                <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" /><circle className="arc" cx="20" cy="20" r="17" pathLength="100" strokeDasharray={`${p.share * 100} 100`} opacity={p.share ? 1 : 0} /></svg>
                {/book/i.test(g.unit) ? <BookOpen className="what" size={15} /> : /session|minute/i.test(g.unit) ? <Leaf className="what" size={15} /> : <Target className="what" size={15} />}
                <Plus className="more" size={15} />
              </button>
              <div><b>{g.title}</b><small>{g.kind === 'steps' ? `${p.current} of ${p.target} milestones` : `${amount(p.current, g.unit)} of ${amount(p.target, g.unit)}`}</small></div>
              <button className="drop" onClick={() => store.remove('goals', g.id)} aria-label={`Remove ${g.title}`}><X size={13} /></button>
            </li>
          )
        })}
        {goals.length === 0 && <li>No goals yet.</li>}
      </ul>
      {adding && <FormModal title="New goal" onClose={() => setAdding(false)} fields={[{ name: 'title', label: 'Goal' }, { name: 'target', label: 'Target number', type: 'number', value: '12' }, { name: 'unit', label: 'Counted in', value: 'times' }]}
        onSave={(v) => store.put('goals', { id: uid(), title: v.title, target: Math.max(1, Number(v.target) || 1), unit: v.unit, current: 0, updatedAt: 0 })} />}
    </section>
  )
}

const SCENES = [
  <><rect width="80" height="80" fill="#f7b28c" /><circle cx="40" cy="46" r="13" fill="#ffe3a8" /><path d="M0 52h80v28H0Z" fill="#7b6aa8" /><path d="M20 60h40M28 68h24" stroke="#ffd9b0" strokeWidth="2" /></>,
  <><rect width="80" height="80" fill="#cfe2f0" /><circle cx="62" cy="18" r="7" fill="#fff" /><path d="M0 62 26 26l18 26 12-16 24 30v14H0Z" fill="#7f97b5" /><path d="M26 26l8 12-8-3-7 5Z" fill="#fff" /><path d="M0 66q40-10 80 0v14H0Z" fill="#6f9a7a" /></>,
  <><rect width="80" height="80" fill="#a9d4e8" />{[[4, 34, '#e9a26c'], [22, 24, '#f0d08a'], [42, 38, '#d9756a'], [60, 28, '#e9b98c']].map(([x, y, c]) => <g key={x}><rect x={x} y={y as number} width="17" height="50" fill={c as string} /><path d={`M${x} ${y}l8.5-9 8.5 9Z`} fill="#a8513f" /><path d={`M${(x as number) + 4} ${(y as number) + 8}h3v5h-3ZM${(x as number) + 10} ${(y as number) + 8}h3v5h-3Z`} fill="#5d4a55" /></g>)}<path d="M0 68h80v12H0Z" fill="#8f7a68" /></>,
]

export function VisionCard({ store }: { store: Store }) {
  const [adding, setAdding] = useState(false)
  const visions = live(store.state.visions)
  return (
    <section className="card vision">
      <header><h2>Vision board</h2><button className="round" onClick={() => setAdding(true)} aria-label="Pin to vision board"><Plus size={17} /></button></header>
      <div>
        {visions.slice(-3).map((v, i) => (
          <figure key={v.id} title={v.note}>
            <button onClick={() => store.remove('visions', v.id)} aria-label={`Remove ${v.title}`}><X size={12} /></button>
            <svg viewBox="0 0 80 80" aria-hidden="true">{SCENES[i % SCENES.length]}</svg>
            <figcaption>{v.title}</figcaption>
          </figure>
        ))}
        {visions.length === 0 && <p>Pin something you want.</p>}
      </div>
      {adding && <FormModal title="Pin a wish" onClose={() => setAdding(false)} fields={[{ name: 'title', label: 'What you want' }, { name: 'note', label: 'Next step', required: false }]}
        onSave={(v) => store.put('visions', { id: uid(), title: v.title, note: v.note, color: '', updatedAt: 0 })} />}
    </section>
  )
}

export function Countdown({ store, today }: { store: Store; today: string }) {
  const [open, setOpen] = useState(false)
  const { title, date } = store.state.countdown
  const days = Math.round((Date.parse(date) - Date.parse(today)) / 86400000)
  return (
    <>
      <button className="card countdown" onClick={() => setOpen(true)} aria-label={`Countdown to ${title}. Change`}>
        <h2>{title}</h2>
        <p>{new Date(`${date}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        <b>{Math.abs(days)}</b>
        <span>{Math.abs(days) === 1 ? 'day' : 'days'} {days < 0 ? 'ago' : 'to go'}</span>
      </button>
      {open && (
        <FormModal title="Countdown" onClose={() => setOpen(false)} fields={[{ name: 'title', label: 'Counting down to', value: title }, { name: 'date', label: 'Date', type: 'date', value: date }]}
          onSave={(v) => v.title && v.date && store.patch({ countdown: { title: v.title, date: v.date } })} />
      )}
    </>
  )
}

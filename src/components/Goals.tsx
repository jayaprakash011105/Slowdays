import { CalendarClock, Check, Link2, Minus, MoreHorizontal, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { amount, BOOKS, categoryOf, CATEGORIES, counted, crossed, progressOf } from '../lib/goals'
import { Goal, live, Vision } from '../lib/state'
import { Store } from '../lib/store'
import { HABIT_ICONS } from './icons'
import Modal, { FormModal } from './Modal'
import { toast } from './Toasts'

const month = (day: string) => new Date(`${day}T12:00`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })

function GoalCard({ store, goal, today, order, onEdit }: { store: Store; goal: Goal; today: string; order: number; onEdit: () => void }) {
  const [party, setParty] = useState(0)
  const [step, setStep] = useState('')
  const kind = categoryOf(goal)
  const Icon = HABIT_ICONS[kind.icon as keyof typeof HABIT_ICONS] ?? HABIT_ICONS.care
  const { current, target, share } = progressOf(goal, store.state)
  const steps = goal.steps ?? []
  const habit = store.state.habits.find((h) => h.id === goal.habitId && !h.deleted)
  const source = goal.habitId === BOOKS ? 'finished books' : habit?.name
  // Big targets move in bigger steps.
  const by = goal.target >= 5000 ? 500 : goal.target >= 500 ? 10 : 1

  const cheer = (next: number) => {
    const [mark] = crossed(share, next)
    if (mark === 1) { setParty((p) => p + 1); toast('Goal reached', goal.title) }
    else if (mark) toast(`${mark * 100}% of the way`, goal.title)
  }
  const nudge = (delta: number) => {
    const auto = counted(goal, store.state)
    const next = Math.max(0, Math.min(Math.max(goal.target, current), current + delta))
    if (next === current) return
    cheer(next / goal.target)
    store.put('goals', { ...goal, current: +(next - auto).toFixed(1) })
  }
  const saveSteps = (next: NonNullable<Goal['steps']>) => {
    if (next.length) cheer(next.filter((x) => x.done).length / next.length)
    store.put('goals', { ...goal, steps: next })
  }
  const late = goal.deadline && goal.deadline < today && share < 1

  return (
    <article className="card goal" style={{ '--c': kind.color, order } as React.CSSProperties}>
      <header>
        <span className="goal-icon"><Icon size={20} strokeWidth={1.7} /></span>
        <div>
          <p className="meta"><b>{kind.label}</b>{goal.deadline && <span className={late ? 'late' : ''}><CalendarClock size={12} /> by {month(goal.deadline)}</span>}</p>
          <h2>{goal.title}</h2>
          {goal.why && <p className="why">“{goal.why}”</p>}
        </div>
        <div className="ring-big" role="img" aria-label={`${Math.round(share * 100)}% done`}>
          <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" /><circle className="arc" cx="32" cy="32" r="28" pathLength="100" strokeDasharray={`${share * 100} 100`} opacity={share ? 1 : 0} /></svg>
          {share >= 1 ? <Check size={20} /> : <span>{Math.round(share * 100)}%</span>}
        </div>
        <button className="dots-menu" onClick={onEdit} aria-label={`Edit ${goal.title}`}><MoreHorizontal size={17} /></button>
      </header>

      {goal.kind === 'steps' ? (
        <>
          <ul>
            {steps.map((s) => (
              <li key={s.id} className={s.done ? 'done' : ''}>
                <button className="tick" aria-pressed={s.done} aria-label={`${s.done ? 'Undo' : 'Finish'} ${s.title}`} onClick={() => saveSteps(steps.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)))}>{s.done && <Check size={12} />}</button>
                <span>{s.title}</span>
                <button className="x" onClick={() => saveSteps(steps.filter((x) => x.id !== s.id))} aria-label={`Remove ${s.title}`}><X size={13} /></button>
              </li>
            ))}
          </ul>
          <form className="milestone" onSubmit={(e) => { e.preventDefault(); if (!step.trim()) return; store.put('goals', { ...goal, steps: [...steps, { id: crypto.randomUUID(), title: step.trim(), done: false }] }); setStep('') }}>
            <Plus size={15} />
            <input value={step} onChange={(e) => setStep(e.target.value)} placeholder="Add a milestone" aria-label={`New milestone for ${goal.title}`} maxLength={80} />
          </form>
        </>
      ) : (
        <>
          <div className="amount">
            <p><b key={current}>{amount(current, goal.unit)}</b> of {amount(target, goal.unit)}</p>
            <button onClick={() => nudge(-by)} disabled={current <= 0} aria-label={`Take ${by} off ${goal.title}`}><Minus size={15} /></button>
            <button onClick={() => nudge(by)} disabled={share >= 1} aria-label={`Add ${by} to ${goal.title}`}><Plus size={15} /></button>
          </div>
          <div className="bar"><b style={{ width: `${share * 100}%` }} /></div>
          {source && <p className="auto"><Link2 size={12} /> Counting {source} automatically</p>}
        </>
      )}
      {party > 0 && <div key={party} className="confetti" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ '--x': `${((i * 53) % 260) - 130}px`, '--y': `${-60 - ((i * 37) % 150)}px`, background: CATEGORIES[i % CATEGORIES.length].color, animationDelay: `${(i % 7) * 0.03}s` } as React.CSSProperties} />)}</div>}
    </article>
  )
}

function GoalForm({ store, goal, today, onClose }: { store: Store; goal: Partial<Goal>; today: string; onClose: () => void }) {
  const [g, setG] = useState<Partial<Goal>>(() => ({ title: '', kind: 'count', target: 12, unit: 'times', category: 'growth', current: 0, deadline: '2027-12-31', why: '', habitId: '', ...goal }))
  const set = (p: Partial<Goal>) => setG((x) => ({ ...x, ...p }))
  const habits = store.state.habits.filter((h) => !h.deleted)
  return (
    <Modal title={g.id ? 'Edit goal' : 'New goal'} onClose={onClose}>
      <form onSubmit={(e) => {
        e.preventDefault()
        store.put('goals', {
          ...g, id: g.id ?? crypto.randomUUID(), title: g.title!.trim(), unit: g.unit!.trim(), target: Math.max(1, Number(g.target) || 1), current: g.current ?? 0,
          habitId: g.habitId || undefined, since: g.habitId ? (g.habitId === goal.habitId ? g.since : today) : undefined, updatedAt: 0,
        } as Goal)
        onClose()
      }}>
        <label>Goal<input value={g.title} onChange={(e) => set({ title: e.target.value })} maxLength={60} required autoFocus /></label>
        <label>Why it matters (optional)<input value={g.why} onChange={(e) => set({ why: e.target.value })} maxLength={100} /></label>
        <div className="row">
          <label>Area<select value={g.category} onChange={(e) => set({ category: e.target.value })}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
          <label>Finish by<input type="date" value={g.deadline} onChange={(e) => set({ deadline: e.target.value })} /></label>
        </div>
        <label>Track with<select value={g.kind} onChange={(e) => set({ kind: e.target.value as Goal['kind'] })}><option value="count">A number</option><option value="steps">Milestones to tick off</option></select></label>
        {g.kind === 'count' && (
          <>
            <div className="row">
              <label>Target<input type="number" min={1} value={g.target} onChange={(e) => set({ target: Number(e.target.value) })} required /></label>
              <label>Counted in<input value={g.unit} onChange={(e) => set({ unit: e.target.value })} maxLength={16} required /></label>
            </div>
            <label>Count automatically from<select value={g.habitId} onChange={(e) => set({ habitId: e.target.value })}>
              <option value="">Nothing, I'll add it myself</option>
              <option value={BOOKS}>Books finished in the library</option>
              {habits.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select></label>
          </>
        )}
        <footer>
          {g.id && <button type="button" className="danger" onClick={() => { store.remove('goals', g.id!); onClose() }}>Delete</button>}
          <span />
          <button type="button" onClick={onClose}>Cancel</button>
          <button className="primary">Save</button>
        </footer>
      </form>
    </Modal>
  )
}

/** Wishes and finished goals pinned up together. */
function Board({ store }: { store: Store }) {
  const [adding, setAdding] = useState(false)
  const visions = live(store.state.visions) as Vision[]
  const reached = live(store.state.goals).filter((g) => progressOf(g, store.state).share >= 1)
  return (
    <div className="year-board">
      {visions.map((v, i) => (
        <figure key={v.id} style={{ '--c': v.color, '--tilt': `${((i * 7) % 7) - 3}deg` } as React.CSSProperties}>
          <div />
          <figcaption><b>{v.title}</b><small>{v.note}</small></figcaption>
          <button onClick={() => store.remove('visions', v.id)} aria-label={`Unpin ${v.title}`}><X size={14} /></button>
        </figure>
      ))}
      {reached.map((g) => (
        <figure key={g.id} className="won" style={{ '--c': categoryOf(g).color, '--tilt': '2deg' } as React.CSSProperties}>
          <div><Check size={40} /></div>
          <figcaption><b>{g.title}</b><small>Reached</small></figcaption>
        </figure>
      ))}
      <button className="new-goal" onClick={() => setAdding(true)}><Plus size={22} />Pin a wish</button>
      {adding && <FormModal title="Pin to your 2027 board" onClose={() => setAdding(false)} fields={[{ name: 'title', label: 'Wish' }, { name: 'note', label: 'A small note', required: false }]}
        onSave={(v) => v.title && store.put('visions', { id: crypto.randomUUID(), title: v.title, note: v.note, color: CATEGORIES[visions.length % CATEGORIES.length].color, updatedAt: 0 })} />}
    </div>
  )
}

export default function Goals({ store, today }: { store: Store; today: string }) {
  const [editing, setEditing] = useState<Partial<Goal> | null>(null)
  const [tab, setTab] = useState<'goals' | 'board'>('goals')
  const goals = live(store.state.goals)
  const done = goals.filter((g) => progressOf(g, store.state).share >= 1).length

  return (
    <div className="goals-page">
      <header>
        <div>
          <small>Goals</small>
          <h1>Where you're headed</h1>
          <p>{goals.length - done} active, {done} achieved</p>
        </div>
        <div className="tabs" role="group" aria-label="View">
          <button aria-pressed={tab === 'goals'} onClick={() => setTab('goals')}>Goals</button>
          <button aria-pressed={tab === 'board'} onClick={() => setTab('board')}>2027 board</button>
        </div>
        <button className="primary add-event" onClick={() => setEditing({})}><Plus size={16} /> Goal</button>
      </header>

      {tab === 'board' ? <Board store={store} /> : (
        <div className="goal-columns">
          {[0, 1].map((side) => (
            <div key={side}>
              {goals.map((g, i) => i % 2 === side && <GoalCard key={g.id} store={store} goal={g} today={today} order={i} onEdit={() => setEditing(g)} />)}
            </div>
          ))}
          {goals.length === 0 && <p>No goals yet. Press “Goal” to start one.</p>}
        </div>
      )}
      {editing && <GoalForm store={store} goal={editing} today={today} onClose={() => setEditing(null)} />}
    </div>
  )
}

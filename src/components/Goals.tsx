import { CalendarClock, Check, ChevronDown, Compass, GripVertical, HouseIcon, Link2, Minus, MoreHorizontal, Hash, ListChecks, Palette, PartyPopper, Library, PenLine, Plane, Plus, Users, X } from 'lucide-react'
import { useId, useLayoutEffect, useRef, useState, ComponentType } from 'react'
import { amount, BOOKS, categoryOf, CATEGORIES, counted, crossed, move, progressOf } from '../lib/goals'
import { Goal, live, Vision } from '../lib/state'
import { Store } from '../lib/store'
import { HABIT_ICONS } from './icons'
import Picture from './Picture'
import Modal, { FormModal } from './Modal'
import { DatePick, shortDate } from './DateCard'
import { toast } from './Toasts'

export const AREA_ICONS = { ...HABIT_ICONS, family: Users, home: HouseIcon, travel: Plane, creative: Palette, spirit: Compass, fun: PartyPopper }



function GoalCard({ store, goal, today, place, onEdit }: { store: Store; goal: Goal; today: string; place: number; onEdit: () => void }) {
  const [party, setParty] = useState(0)
  const [step, setStep] = useState('')
  const [stepDate, setStepDate] = useState('')
  const [order, setDragOrder] = useState<NonNullable<Goal['steps']> | null>(null)
  const kind = categoryOf(goal)
  const Icon = AREA_ICONS[kind.icon as keyof typeof AREA_ICONS] ?? AREA_ICONS.care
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
  // The list follows the finger while dragging and is saved on release.
  const drag = (e: React.PointerEvent, id: string) => {
    if (e.button !== 0) return
    e.preventDefault()
    const list = e.currentTarget.closest('ul')!
    let next = steps
    setDragOrder(next)
    const onMove = (ev: PointerEvent) => {
      const rows = [...list.querySelectorAll<HTMLElement>('li')]
      const over = rows.findIndex((li) => { const r = li.getBoundingClientRect(); return ev.clientY >= r.top && ev.clientY < r.bottom })
      const from = next.findIndex((x) => x.id === id)
      if (over < 0 || over === from) return
      next = move(next, from, over)
      setDragOrder(next)
    }
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      setDragOrder(null)
      if (next !== steps) store.put('goals', { ...goal, steps: next })
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }
  const nudgeStep = (e: React.KeyboardEvent, i: number) => {
    const to = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : -1
    if (to < 0 || to >= steps.length) return
    e.preventDefault()
    store.put('goals', { ...goal, steps: move(steps, i, to) })
  }
  const late = goal.deadline && goal.deadline < today && share < 1

  return (
    <article className="card goal" style={{ '--c': kind.color, order: place } as React.CSSProperties}>
      <header>
        <span className="goal-icon"><Icon size={20} strokeWidth={1.7} /></span>
        <div>
          <p className="meta"><b>{kind.label}</b>{goal.deadline && <span className={late ? 'late' : ''}><CalendarClock size={12} /> by {shortDate(goal.deadline)}</span>}</p>
          <h2>{goal.title}</h2>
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
            {(order ?? steps).map((s, i) => (
              <li key={s.id} className={`${s.done ? 'done' : ''} ${order ? 'sorting' : ''}`}>
                <button className="grip" onPointerDown={(e) => drag(e, s.id)} onKeyDown={(e) => nudgeStep(e, i)} aria-label={`Move ${s.title}, use up and down arrows`} title="Drag to reorder"><GripVertical size={14} /></button>
                <button className="tick" aria-pressed={s.done} aria-label={`${s.done ? 'Undo' : 'Finish'} ${s.title}`} onClick={() => saveSteps(steps.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)))}>{s.done && <Check size={12} />}</button>
                <span>{s.title}</span>
                <DatePick chip clearable value={s.date} label={`Date for ${s.title}`} late={!s.done && !!s.date && (s.date < today || (!!goal.deadline && s.date > goal.deadline))} onChange={(date) => saveSteps(steps.map((x) => (x.id === s.id ? { ...x, date: date || undefined } : x)))} />
                <button className="x" onClick={() => saveSteps(steps.filter((x) => x.id !== s.id))} aria-label={`Remove ${s.title}`}><X size={13} /></button>
              </li>
            ))}
          </ul>
          <form className="milestone" onSubmit={(e) => { e.preventDefault(); if (!step.trim()) return; store.put('goals', { ...goal, steps: [...steps, { id: crypto.randomUUID(), title: step.trim(), done: false, date: stepDate || undefined }] }); setStep(''); setStepDate('') }}>
            <Plus size={15} />
            <input value={step} onChange={(e) => setStep(e.target.value)} placeholder="Add a milestone" aria-label={`New milestone for ${goal.title}`} maxLength={80} />
            <DatePick chip clearable value={stepDate} label="Date for the new milestone" onChange={setStepDate} />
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

type Choice = { value: string; label: string; color: string; Icon: ComponentType<{ size?: number }> }

/** A compact dropdown. Its list floats above the form, so opening it moves nothing. */
export function Picker({ label, value, choices, onPick }: { label: string; value: string; choices: Choice[]; onPick: (value: string) => void }) {
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const now = choices.find((c) => c.value === value) ?? choices[0]

  // Sits under the button, or above it when there is more room there.
  useLayoutEffect(() => {
    if (!open || !button.current || !list.current) return
    const r = button.current.getBoundingClientRect()
    const below = window.innerHeight - r.bottom - 14
    const up = below < 220 && r.top - 14 > below
    Object.assign(list.current.style, {
      left: `${r.left}px`, width: `${r.width}px`, maxHeight: `${Math.min(240, up ? r.top - 14 : below)}px`,
      top: up ? 'auto' : `${r.bottom + 6}px`, bottom: up ? `${window.innerHeight - r.top + 6}px` : 'auto',
    })
    const close = (e: Event) => e.target !== list.current && list.current?.hidePopover()
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => { window.removeEventListener('scroll', close, true); window.removeEventListener('resize', close) }
  }, [open])

  return (
    <div className="picker">
      <button type="button" ref={button} className="picker-now" popoverTarget={id} aria-expanded={open} style={{ '--c': now.color } as React.CSSProperties}>
        <i><now.Icon size={14} /></i>
        <span><small>{label}</small>{now.label}</span>
        <ChevronDown size={15} />
      </button>
      <div id={id} ref={list} popover="auto" className="picker-list" role="group" aria-label={label} onToggle={(e) => setOpen(e.newState === 'open')}>
        {choices.map((c) => (
          <button type="button" key={c.value} aria-pressed={c.value === now.value} style={{ '--c': c.color } as React.CSSProperties} onClick={() => { onPick(c.value); list.current?.hidePopover() }}>
            <c.Icon size={13} />{c.label}
          </button>
        ))}
      </div>
    </div>
  )
}

const iconFor = (name: string) => AREA_ICONS[name as keyof typeof AREA_ICONS] ?? AREA_ICONS.care

function GoalForm({ store, goal, today, onClose }: { store: Store; goal: Partial<Goal>; today: string; onClose: () => void }) {
  const [g, setG] = useState<Partial<Goal>>(() => ({ title: '', kind: 'count', target: 12, unit: 'times', category: 'growth', current: 0, deadline: '2027-12-31', habitId: '', ...goal }))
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
        <Picker label="Area" value={g.category!} onPick={(category) => set({ category })} choices={CATEGORIES.map((c) => ({ value: c.id, label: c.label, color: c.color, Icon: iconFor(c.icon) }))} />
        <div className="row">
          <div className="date-label">Finish by<DatePick label="Finish by" value={g.deadline} clearable onChange={(deadline) => set({ deadline })} /></div>
        </div>
        <Picker label="Track with" value={g.kind!} onPick={(kind) => set({ kind: kind as Goal['kind'] })} choices={[
          { value: 'count', label: 'A number', color: 'var(--accent)', Icon: Hash },
          { value: 'steps', label: 'Milestones to tick off', color: 'var(--accent)', Icon: ListChecks },
        ]} />
        {g.kind === 'count' && (
          <>
            <div className="row">
              <label>Target<input type="number" min={1} value={g.target} onChange={(e) => set({ target: Number(e.target.value) })} required /></label>
              <label>Counted in<input value={g.unit} onChange={(e) => set({ unit: e.target.value })} maxLength={16} required /></label>
            </div>
            <Picker label="Count automatically from" value={g.habitId!} onPick={(habitId) => set({ habitId })} choices={[
              { value: '', label: 'Add it myself', color: '#9a8c7c', Icon: PenLine },
              { value: BOOKS, label: 'Library books', color: '#5f8f95', Icon: Library },
              ...habits.map((h) => ({ value: h.id, label: h.name, color: h.color, Icon: iconFor(h.icon) })),
            ]} />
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
  const visions = (live(store.state.visions) as Vision[]).filter((v) => !v.kind)
  const reached = live(store.state.goals).filter((g) => progressOf(g, store.state).share >= 1)
  return (
    <div className="year-board">
      {visions.map((v, i) => (
        <figure key={v.id} style={{ '--c': v.color, '--tilt': `${((i * 7) % 7) - 3}deg` } as React.CSSProperties}>
          <div><Picture vision={v} /></div>
          <figcaption><b>{v.title}</b><small>{v.done ? 'Came true' : v.note}</small></figcaption>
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
              {goals.map((g, i) => i % 2 === side && <GoalCard key={g.id} store={store} goal={g} today={today} place={i} onEdit={() => setEditing(g)} />)}
            </div>
          ))}
          {goals.length === 0 && <p>No goals yet. Press “Goal” to start one.</p>}
        </div>
      )}
      {editing && <GoalForm store={store} goal={editing} today={today} onClose={() => setEditing(null)} />}
    </div>
  )
}

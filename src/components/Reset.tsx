import { ArrowLeft, ArrowRight, Check, Flame, Undo2, X } from 'lucide-react'
import { CSSProperties, PointerEvent, useEffect, useRef, useState } from 'react'
import { addDays } from '../lib/dates'
import { leftovers, MILESTONES, resetStreak, reviewWeek, weekStats } from '../lib/reset'
import { live, State, Task } from '../lib/state'
import { Store } from '../lib/store'
import Modal from './Modal'

const STEPS = ['Look back', 'Clear the desk', 'Reflect', 'Plan the week', 'Seal it']
const QUESTIONS = [['well', 'What went well?', 'The morning walks'], ['wait', 'What can wait?', 'Repainting the shelf'], ['next', 'What matters next week?', 'Sleep before eleven']] as const
const ART = [['📌', '#fde6dd'], ['🗂️', '#e3eefb'], ['💬', '#e6f4e9'], ['📝', '#fdf1cf'], ['🌱', '#efe6fb']]

const date = (day: string, o: Intl.DateTimeFormatOptions) => new Date(`${day}T12:00`).toLocaleDateString('en-GB', o)
const longDay = (day: string) => date(day, { weekday: 'long', day: 'numeric', month: 'long' })
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const artFor = (id: string) => ART[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % ART.length]
const weeks = (n: number) => `${n} ${n === 1 ? 'week' : 'weeks'}`

/** The top card can be dragged right to keep, left to let go, or tapped to turn over. */
function Deck({ tasks, moved, onSort, onUndo, canUndo }: { tasks: Task[]; moved: number; onSort: (t: Task, keep: boolean) => void; onUndo: () => void; canUndo: boolean }) {
  const [turned, setTurned] = useState('')
  const card = useRef<HTMLDivElement>(null)
  const from = useRef<number | null>(null)
  const busy = useRef(false)
  const top = tasks[0]

  const lean = (dx: number) => {
    const el = card.current!
    el.style.transform = dx ? `translateX(${dx}px) rotate(${dx / 16}deg)` : ''
    el.style.setProperty('--keep', String(Math.max(0, dx / 60)))
    el.style.setProperty('--drop', String(Math.max(0, -dx / 60)))
  }
  const sort = (keep: boolean) => {
    const el = card.current
    if (!el || !top || busy.current) return
    busy.current = true
    const done = () => { busy.current = false; onSort(top, keep) }
    if (still()) return done()
    el.animate([{ transform: el.style.transform || 'none', opacity: 1 }, { transform: `translate(${keep ? 260 : -260}px, 20px) rotate(${keep ? 24 : -24}deg)`, opacity: 0 }], { duration: 300, easing: 'ease-in' }).onfinish = done
  }
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (busy.current) return
    from.current = e.clientX
    e.currentTarget.setPointerCapture(e.pointerId)
    e.currentTarget.style.transition = 'none'
  }
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (from.current === null) return
    const dx = e.clientX - from.current
    from.current = null
    e.currentTarget.style.transition = ''
    if (Math.abs(dx) > 60) return sort(dx > 0)
    lean(0)
    if (Math.abs(dx) < 6) setTurned(turned === top.id ? '' : top.id)
  }

  return (
    <>
      <div className="rs-deck">
        {!top && (
          <div className="rs-card">
            <span className="rs-art" style={{ background: '#e6f4e9' }}>🌿</span>
            <div className="rs-h">A clear desk</div>
            <p>{moved ? `${moved} going into next week` : 'Nothing is waiting'}</p>
          </div>
        )}
        {tasks.slice(0, 3).map((t, i) => {
          const [icon, tint] = artFor(t.id)
          const back = !i && turned === t.id
          return (
            <div
              key={t.id}
              ref={i ? undefined : card}
              className={`rs-card${i ? '' : ' first'}${back ? ' back' : ''}`}
              style={{ '--under': i, zIndex: 3 - i } as CSSProperties}
              {...(i ? { 'aria-hidden': true } : {
                tabIndex: 0, role: 'group', 'aria-label': `${t.title}. Right arrow keeps, left arrow lets go.`,
                onPointerDown: down, onPointerUp: up,
                onPointerMove: (e: PointerEvent) => from.current !== null && lean(e.clientX - from.current),
                onPointerCancel: () => { from.current = null; lean(0) },
                onKeyDown: (e: React.KeyboardEvent) => {
                  if (e.key === 'ArrowRight') sort(true)
                  else if (e.key === 'ArrowLeft') sort(false)
                  else if (e.key === 'Enter') setTurned(back ? '' : t.id)
                },
              })}
            >
              {!i && <><span className="rs-tag keep">Keep</span><span className="rs-tag drop">Let go</span></>}
              {back ? <><div className="rs-h">{t.title}</div><p>Planned for {longDay(t.day)}</p></> : <><span className="rs-art" style={{ background: tint }}>{icon}</span><div className="rs-h">{t.title}</div></>}
            </div>
          )
        })}
      </div>
      <div className="rs-ctl">
        {top && <button className="no" aria-label="Let go" onClick={() => sort(false)}><X size={19} /></button>}
        {(top || canUndo) && <button aria-label="Undo" disabled={!canUndo} onClick={onUndo}><Undo2 size={17} /></button>}
        {top && <button className="yes" aria-label="Keep for next week" onClick={() => sort(true)}><Check size={19} /></button>}
      </div>
    </>
  )
}

const LEAVES = [[-9, 9, -60], [-14, 2, -20], [-14, -7, 15], [-10, -14, 45]]

/** A five-sided medal with a laurel: gold once earned, grey before. */
function Badge({ on }: { on: boolean }) {
  const half = LEAVES.map(([x, y, turn]) => <ellipse key={y} cx={x} cy={y} rx="3.6" ry="6.5" transform={`rotate(${turn} ${x} ${y})`} />)
  const face = on ? '#f6cd55' : '#e2dfda'
  return (
    <svg viewBox="-32 -32 64 64" aria-hidden="true">
      <path d="M0-27 26-8 16 23H-16L-26-8Z" fill={face} stroke={face} strokeWidth="9" strokeLinejoin="round" />
      <g fill={on ? '#a9781f' : '#bbb6ae'}>{half}<g transform="scale(-1 1)">{half}</g></g>
    </svg>
  )
}

function Reward({ streak, claimable, claimed, onClaim, onClose }: { streak: number; claimable: boolean; claimed: boolean; onClaim: () => void; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const badge = useRef<HTMLDivElement>(null)
  const fill = useRef<HTMLElement>(null)
  const hold = useRef<Animation | null>(null)
  const [party, setParty] = useState(false)
  const next = MILESTONES.find(([n]) => n > streak)
  const earned = MILESTONES.find(([n]) => n === streak)

  useEffect(() => {
    if (!party || still()) return
    badge.current?.animate([{ transform: 'rotateY(0) scale(1)' }, { transform: 'rotateY(360deg) scale(1.3)' }, { transform: 'rotateY(720deg) scale(1)' }], { duration: 1200, easing: 'ease-out' })
  }, [party])

  const start = () => {
    if (hold.current || !fill.current) return
    hold.current = fill.current.animate([{ width: '0' }, { width: '100%' }], { duration: 1100, fill: 'forwards' })
    hold.current.onfinish = () => { setParty(true); onClaim() }
  }
  const stop = () => {
    if (hold.current?.playState !== 'running') return
    hold.current.cancel()
    hold.current = null
  }

  return (
    <Modal title="Streak rewards" className="rs-reward" onClose={onClose}>
      <div className="rs-pop" ref={box}>
        <div className="rs-inner">
          <div className="rs-badge" ref={badge}><Badge on={streak > 0 || claimable} /></div>
          <b>{streak} week streak{claimed ? '!' : ''}</b>
          <p>{claimed && earned ? `${earned[1]} reward unlocked` : next ? `${weeks(next[0] - streak)} to ${next[1]}` : 'Every reward is yours'}</p>
          <div className="rs-track">
            {MILESTONES.map(([n, name], i) => {
              const before = i ? MILESTONES[i - 1][0] : 0
              return [
                i > 0 && <span key={`l${n}`} className="rs-line"><i style={{ width: `${Math.max(0, Math.min(1, (streak - before) / (n - before))) * 100}%` }} /></span>,
                <div key={n} className="rs-mile"><Badge on={streak >= n} />{name}</div>,
              ]
            })}
          </div>
        </div>
        {claimable && !claimed ? (
          <button className="rs-claim" autoFocus onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
            onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); start() } }} onKeyUp={stop}>
            <i ref={fill} /><span>Hold to claim</span>
          </button>
        ) : (
          <button className="rs-claim" autoFocus onClick={onClose}><span>{claimed ? 'Done' : 'Seal the week to claim'}</span></button>
        )}
        {party && Array.from({ length: 36 }, (_, i) => <em key={i} className="rs-bit" style={{ '--x': `${((i * 47) % 100) - 50}`, '--d': `${(i % 9) * 0.05}s`, background: ['#f6cd55', '#e98fa3', '#6f9a7a', '#7f9fd0'][i % 4] } as CSSProperties} />)}
      </div>
    </Modal>
  )
}

function Plant({ step }: { step: number }) {
  return (
    <svg className="rs-plant" viewBox="0 0 100 120" role="img" aria-label="A plant that grows with each step">
      <g className="rs-grow" style={{ transform: `scale(${0.4 + step * 0.15})` }}>
        <path d="M50 90C44 74 56 62 50 46S52 30 50 24" stroke="#4f7a4a" strokeWidth="3.5" fill="none" />
        <path d="M49 76C34 80 24 70 24 60c14-2 25 6 25 16ZM50 46C38 48 30 40 30 32c12-2 20 4 20 14Z" fill="#6f9a7a" />
        <path d="M52 64C66 68 78 58 78 48c-14-2-26 6-26 16Z" fill="#7faa84" />
        <g style={{ opacity: step === 4 ? 1 : 0, transition: 'opacity .6s' }}>
          <g fill="#e98fa3">{[[50, 11], [61, 19], [57, 31], [43, 31], [39, 19]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="8" />)}</g>
          <circle cx="50" cy="22" r="7" fill="#f2c14e" />
        </g>
      </g>
      <path d="M26 90h48l-7 28H33Z" fill="#c97560" />
      <path d="M24 87h52v7H24Z" fill="#d98a72" />
    </svg>
  )
}

export default function ResetPage({ store, today }: { store: Store; today: string }) {
  const { state } = store
  // Held for as long as the page is open, so sealing on a Monday does not jump to the new week.
  const [week] = useState(() => reviewWeek(today, state.review))
  const saved = state.review[week] ?? { well: '', wait: '', next: '' }
  const [step, setStep] = useState(saved.sealed ? 4 : 0)
  const [reached, setReached] = useState(step)
  const [history, setHistory] = useState<Task[]>([])
  const [picked, setPicked] = useState('')
  const [sealing, setSealing] = useState(false)
  const [reward, setReward] = useState(false)

  const nextMonday = addDays(week, 7)
  const stats = weekStats(state, week, today)
  const waiting = leftovers(state.tasks, week)
  const coming = live(state.tasks).filter((t) => !t.done && t.day >= nextMonday && t.day <= addDays(nextMonday, 6))
  const streak = resetStreak(state.review, week)

  const write = (change: Partial<State['review'][string]>) =>
    store.patch((s) => ({ review: { ...s.review, [week]: { ...(s.review[week] ?? { well: '', wait: '', next: '' }), ...change } } }))
  const go = (n: number) => { setStep(n); setReached((r) => Math.max(r, n)); setPicked('') }

  const sort = (task: Task, keep: boolean) => {
    setHistory((h) => [...h, task])
    if (keep) store.put('tasks', { ...task, day: nextMonday })
    else store.remove('tasks', task.id)
  }
  const undo = () => {
    const task = history[history.length - 1]
    if (!task) return
    store.put('tasks', task)
    setHistory(history.slice(0, -1))
  }

  useEffect(() => {
    if (!sealing) return
    const id = setTimeout(() => { setSealing(false); write({ sealed: true }); if (!saved.claimed) setReward(true) }, still() ? 0 : 2000)
    return () => clearTimeout(id)
  }, [sealing])

  return (
    <div className="rs-page">
      <header className="rs-head">
        <div><p>Week of {date(week, { day: 'numeric', month: 'long' })}</p><h1>Sunday reset</h1></div>
        <button className="rs-flame" onClick={() => setReward(true)}><Flame size={17} /> {streak} week streak</button>
      </header>

      <div className="rs-grid">
        <aside>
          <ol>
            {STEPS.map((name, i) => (
              <li key={name}>
                <button className={i !== step && i < reached ? 'done' : ''} aria-current={i === step ? 'step' : undefined} onClick={() => go(i)}>
                  <span>{i !== step && i < reached ? <Check size={12} /> : i + 1}</span>{name}
                </button>
              </li>
            ))}
          </ol>
          <div className="card rs-pot"><Plant step={reached} /></div>
        </aside>

        <section className="card rs-pane">
          <div className="rs-step" key={step}>
            {step === 0 && (
              <>
                <h2>Your week, gently</h2>
                <p>No scores, just what happened.</p>
                <div className="rs-stats">
                  {([[`${stats.kept}%`, 'habits kept'], [stats.tasks, 'tasks done'], [stats.pages, 'pages read'], [`₹${stats.spent.toLocaleString('en-IN')}`, 'spent']] as const).map(([n, label]) => <div key={label}><b>{n}</b>{label}</div>)}
                </div>
                <div className="rs-bars">
                  {stats.days.map((d) => (
                    <div key={d.day} title={`${longDay(d.day)}: ${Math.round(d.share * 100)}% of habits`}>
                      <span><i style={{ height: `${Math.max(3, d.share * 100)}%` }} /></span>{date(d.day, { weekday: 'short' })}
                    </div>
                  ))}
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <h2>Clear the desk</h2>
                <p>{waiting.length ? `${waiting.length} unfinished. Swipe right to keep, left to let go.` : 'All sorted.'}</p>
                <Deck tasks={waiting} moved={coming.length} onSort={sort} onUndo={undo} canUndo={history.length > 0} />
              </>
            )}

            {step === 2 && (
              <>
                <h2>Three small questions</h2>
                <p>A line each is plenty.</p>
                {QUESTIONS.map(([key, label, hint]) => (
                  <label key={key} className="rs-ask">{label}<textarea rows={2} maxLength={300} placeholder={hint} value={saved[key]} onChange={(e) => write({ [key]: e.target.value })} /></label>
                ))}
              </>
            )}

            {step === 3 && (
              <>
                <h2>Plan the week</h2>
                <p>{!coming.length ? 'Nothing is set for next week yet. Keep a card to place it here.' : picked ? 'Now tap a day.' : 'Pick a task, then a day.'}</p>
                <div className="rs-chips">
                  {coming.map((t) => <button key={t.id} aria-pressed={picked === t.id} onClick={() => setPicked(picked === t.id ? '' : t.id)}>{t.title}</button>)}
                </div>
                <div className="rs-days">
                  {Array.from({ length: 7 }, (_, i) => addDays(nextMonday, i)).map((day) => (
                    <button key={day} onClick={() => {
                      const task = coming.find((t) => t.id === picked)
                      if (!task) return
                      store.put('tasks', { ...task, day })
                      setPicked('')
                    }}>
                      <b>{date(day, { weekday: 'short' })}</b>
                      {coming.filter((t) => t.day === day).map((t) => <span key={t.id}>{t.title}</span>)}
                    </button>
                  ))}
                </div>
              </>
            )}

            {step === 4 && (
              <div className="rs-seal">
                <h2>{saved.sealed ? 'Your week is kept' : 'Seal the week'}</h2>
                <p>{saved.sealed ? 'See you next Sunday.' : 'Your three answers are kept with this week.'}</p>
                <div className={`rs-env${saved.sealed || sealing ? ' shut' : ''}`}>
                  <div className="bk" />
                  <div className="letter">{date(week, { day: 'numeric', month: 'short' })}<small>{stats.kept}% kept · {stats.tasks} done</small></div>
                  <div className="front" />
                  <div className="flap" />
                  <div className="wax" />
                </div>
                {saved.sealed ? (
                  <>
                    <button className="rs-primary" onClick={() => setReward(true)}>{saved.claimed ? 'View reward' : 'Claim reward'}</button>
                    <button className="rs-quiet" onClick={() => write({ sealed: false })}>Open it again</button>
                  </>
                ) : (
                  <button className="rs-primary" disabled={sealing} onClick={() => setSealing(true)}>Seal this week</button>
                )}
              </div>
            )}
          </div>

          <div className="rs-nav">
            {step > 0 ? <button className="rs-quiet" onClick={() => go(step - 1)}><ArrowLeft size={14} /> Back</button> : <span />}
            {step < 4 && <button className="rs-primary" onClick={() => go(step + 1)}>Next <ArrowRight size={14} /></button>}
          </div>
        </section>
      </div>

      {reward && <Reward streak={streak} claimable={!!saved.sealed} claimed={!!saved.claimed} onClaim={() => write({ claimed: true })} onClose={() => setReward(false)} />}
    </div>
  )
}

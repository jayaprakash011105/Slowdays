import { Flame, Moon, Plus, Sprout, Sun, Sunrise, Sunset, Zap } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import Calendar, { View } from './components/calendar/Calendar'
import { MoodCard, Schedule, TopThree } from './components/cards/Day'
import VisionBoard from './components/Vision'
import { Balance, Breathe, Consistency, Countdown, GoalsCard, Orchard, VisionCard } from './components/cards/Growth'
import { Library } from './components/cards/Books'
import LibraryPage from './components/Library'
import MoneyPage from './components/Money'
import NotesPage from './components/Notes'
import ResetPage from './components/Reset'
import SyncPanel from './components/SyncPanel'
import { useSync } from './components/useSync'
import { SleepCard } from './components/cards/Life'
import { WaterCard } from './components/cards/Water'
import Toasts, { toast } from './components/Toasts'
import TrackerLibrary from './components/TrackerLibrary'
import Flower from './components/Flower'
import HabitEditor from './components/HabitEditor'
import HabitTile from './components/HabitTile'
import Modal from './components/Modal'
import Goals from './components/Goals'
import Journal from './components/Journal'
import Scene, { Phase, phaseFor } from './components/Scene'
import Sidebar, { SECTIONS } from './components/Sidebar'
import { dayKey, weekStart } from './lib/dates'
import { FULL_TREE } from './lib/tree'
import { Habit, isDone, streakFor, totalXp, valueOn, xpFor, XP_PER_LEVEL, XP_PER_TASK, isWater, litres } from './lib/habits'
import { checkedIn, entryDays, XP_PER_CHECKIN } from './lib/journal'
import { parseQuick } from './lib/parse'
import { Item, lastDays, live } from './lib/state'
import { Store, useStore } from './lib/store'

const PHASES: [Phase, typeof Sun][] = [['dawn', Sunrise], ['day', Sun], ['dusk', Sunset], ['night', Moon]]
/** The whole screen takes the theme of the time of day. */
const THEMES: Record<Phase, { name: string; theme: string }> = {
  dawn: { name: 'Sage Morning', theme: 'sage' },
  day: { name: 'Mocha Cream', theme: 'mocha' },
  dusk: { name: 'Blush', theme: 'blush' },
  night: { name: 'Plum Night', theme: 'plum' },
}
/** Where each habit's flower stands: centre %, distance from the bottom in px, height when in bloom. */
const SPOTS = [[4.2, 90, 78], [11.3, 84, 120], [18.5, 94, 140], [25.6, 58, 132], [32.5, 92, 112], [39.7, 58, 100], [46.8, 68, 128], [54, 66, 124], [61, 62, 96], [68.4, 62, 148], [74.6, 56, 96], [81.7, 26, 100], [88.8, 60, 104], [95.6, 34, 96]]

function useNarrow() {
  const query = '(max-width: 700px)'
  const [narrow, setNarrow] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const m = matchMedia(query)
    const change = () => setNarrow(m.matches)
    m.addEventListener('change', change)
    return () => m.removeEventListener('change', change)
  }, [])
  return narrow
}

function QuickAdd({ store, today, onClose }: { store: Store; today: string; onClose: () => void }) {
  const [text, setText] = useState('')
  const parsed = parseQuick(text)
  const where = !parsed ? '' : parsed.type === 'event' ? `Calendar · ${parsed.day} at ${parsed.time}` : parsed.type === 'task' ? `To do · ${parsed.day}` : parsed.type === 'money' ? `Money · ${parsed.amount.toLocaleString()}` : `Water · ${litres(parsed.litres)} L`
  const save = () => {
    if (!parsed) return
    const base = { id: crypto.randomUUID(), updatedAt: 0 }
    if (parsed.type === 'event') store.put('events', { ...base, title: parsed.title, day: parsed.day, time: parsed.time })
    else if (parsed.type === 'task') store.put('tasks', { ...base, title: parsed.title, day: parsed.day, done: false })
    else if (parsed.type === 'money') store.put('money', { ...base, title: parsed.title, amount: parsed.amount, day: parsed.day })
    else {
      const water = store.state.habits.find((h) => !h.deleted && isWater(h))
      if (water) store.addValue(water.id, today, parsed.litres)
    }
    onClose()
  }
  return (
    <Modal title="What's on your mind?" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); save() }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="dentist friday 3pm" autoFocus aria-label="Quick add" />
        <p className="hint">{where || 'Try "groceries ₹420" or "drank 2 glasses of water".'}</p>
        <footer><span /><button type="button" onClick={onClose}>Cancel</button><button className="primary">Add</button></footer>
      </form>
    </Modal>
  )
}

export default function App() {
  const store = useStore()
  const { state } = store
  const sync = useSync(store)
  const narrow = useNarrow()
  const [section, setSection] = useState('home')
  const [calendarView, setCalendarView] = useState<View>(() => (matchMedia('(max-width: 700px)').matches ? 'day' : 'week'))
  const [editing, setEditing] = useState<Habit | 'new' | null>(null)
  const [picking, setPicking] = useState(false)
  const [dialog, setDialog] = useState<'quick' | 'settings' | null>(null)
  // A look picked by hand lasts until the clock moves on to the next part of the day.
  const [preview, setPreview] = useState<{ phase: Phase; during: Phase } | null>(null)
  const [now, setNow] = useState(() => new Date())

  // Tick every second while a timer runs, otherwise often enough to notice midnight.
  useEffect(() => {
    setNow(new Date())
    const id = setInterval(() => setNow(new Date()), state.timer ? 1000 : 30000)
    return () => clearInterval(id)
  }, [state.timer])

  const real = phaseFor(now.getHours())
  const phase = preview?.during === real ? preview.phase : real
  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = THEMES[phase].theme
  }, [phase])

  const today = dayKey(now)
  const week = lastDays(today, 7)
  // Water leads the list, so adding it back does not leave it at the very bottom.
  const habits = state.habits.filter((h) => !h.deleted).sort((a, b) => Number(isWater(b)) - Number(isWater(a)))
  const habit = (icon: string) => habits.find((h) => h.icon === icon)

  const liveValue = (h: Habit) => {
    const t = state.timer
    const running = t?.habitId === h.id && dayKey(new Date(t.startedAt)) === today
    return valueOn(state.logs, h.id, today) + (running ? Math.max(0, now.getTime() - t.startedAt) / 60000 : 0)
  }

  // A timer that reaches its goal stops by itself.
  const running = habits.find((h) => h.id === state.timer?.habitId)
  const reached = running && state.timer && valueOn(state.logs, running.id, dayKey(new Date(state.timer.startedAt))) + (now.getTime() - state.timer.startedAt) / 60000 >= running.target
  useEffect(() => {
    if (reached) store.stopTimer()
  }, [reached])

  const done = habits.filter((h) => isDone(h, state.logs, today))
  const tasksDone = live(state.tasks).filter((t) => t.done)
  const xpToday = done.reduce((sum, h) => sum + xpFor(h), 0) + tasksDone.filter((t) => t.day === today).length * XP_PER_TASK + (checkedIn(state, today) ? XP_PER_CHECKIN : 0)
  const xp = totalXp(state.habits, state.logs) + tasksDone.length * XP_PER_TASK + entryDays(state).length * XP_PER_CHECKIN
  // The tree is new every Monday and grows on this week's work only.
  const monday = weekStart(today)
  const thisWeek = Object.fromEntries(Object.entries(state.logs).filter(([day]) => day >= monday && day <= today))
  const weekXp = totalXp(state.habits, thisWeek) + tasksDone.filter((t) => t.day >= monday && t.day <= today).length * XP_PER_TASK
    + entryDays(state).filter((d) => d >= monday && d <= today).length * XP_PER_CHECKIN
  const level = Math.floor(xp / XP_PER_LEVEL) + 1
  const streaks = new Map(habits.map((h) => [h.id, streakFor(h, state.logs, today)]))
  const best = Math.max(0, ...[...streaks.values()].map((s) => s.streak))
  const daysOff = Math.max(0, ...[...streaks.values()].map((s) => s.daysOff))

  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  // Celebrate a new level, but not the one you arrive with.
  const lastLevel = useRef(level)
  useEffect(() => {
    if (level > lastLevel.current) toast(`Level ${level} reached`, 'Nice going')
    lastLevel.current = level
  }, [level])
  const lastWeekXp = useRef(weekXp)
  useEffect(() => {
    if (weekXp >= FULL_TREE && lastWeekXp.current < FULL_TREE) toast('Full bloom', 'Your tree is fully grown this week')
    lastWeekXp.current = weekXp
  }, [weekXp])
  const checked = checkedIn(state, today)
  const wasChecked = useRef(checked)
  useEffect(() => {
    if (checked && !wasChecked.current) toast(`+${XP_PER_CHECKIN} XP for checking in`, 'Thanks for checking in with yourself')
    wasChecked.current = checked
  }, [checked])
  const current = SECTIONS.find((s) => s.id === section)!
  const water = habits.find(isWater)
  const hasSamples = [state.tasks, state.events, state.books, state.goals, state.visions].some((l) => live<Item>(l).some((x) => x.sample))

  const addTo = (icon: string, amount: number) => {
    const h = habit(icon)
    if (h) store.addValue(h.id, today, amount)
  }

  return (
    <div className="app">
      <Sidebar section={section} level={level} progress={(xp % XP_PER_LEVEL) / XP_PER_LEVEL} onSection={(id) => { setCalendarView(narrow ? 'day' : 'week'); setSection(id) }} onAdd={() => setDialog('quick')} onSettings={() => setDialog('settings')} />

      <main>
        {section === 'calendar' ? (
          <Calendar store={store} today={today} now={now} initial={calendarView} />
        ) : section === 'journal' ? (
          <Journal store={store} today={today} />
        ) : section === 'goals' ? (
          <Goals store={store} today={today} />
        ) : section === 'library' ? (
          <LibraryPage store={store} today={today} perDay={habit('read')?.target ?? 20} pagesOn={(day) => valueOn(state.logs, habit('read')?.id ?? '', day)} onRead={(pages) => addTo('read', pages)} />
        ) : section === 'vision' ? (
          <VisionBoard store={store} today={today} />
        ) : section === 'money' ? (
          <MoneyPage store={store} today={today} />
        ) : section === 'notes' ? (
          <NotesPage store={store} today={today} />
        ) : section === 'reset' ? (
          <ResetPage store={store} today={today} />
        ) : section !== 'home' ? (
          <section className="card soon">
            <current.Icon size={34} />
            <h1>{current.label}</h1>
            <p>This page is not built yet. It arrives in stage {current.stage}.</p>
          </section>
        ) : (
          <>
            <section className={`hero ${phase}`}>
              <Scene phase={phase} narrow={narrow} />
              <div className="garden">
                {habits.map((h, i) => {
                  const [left, bottom, height] = SPOTS[i % SPOTS.length]
                  const bloom = isDone(h, state.logs, today)
                  return (
                    <div key={h.id} title={h.name} style={{ left: `${left}%`, bottom: `${bottom - 24}px`, translate: '-50% 0' }}>
                      <Flower color={h.color} variant={i} bloom={bloom} height={(bloom ? height : 82) * (narrow ? 0.7 : 1)} />
                    </div>
                  )
                })}
              </div>
              <div className="greeting">
                <h1>{greeting}{state.name && `, ${state.name}`}</h1>
                <p>{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}. {done.length} of {habits.length} in bloom.</p>
              </div>
              <div className="stats">
                <span className="pill"><Flame size={14} /> {best} {best === 1 ? 'day' : 'days'}</span>
                <span className="pill"><Zap size={14} /> {xpToday} XP today</span>
                <div className="pill phases" role="group" aria-label="Time of day">
                  {PHASES.map(([p, Icon]) => <button key={p} aria-label={THEMES[p].name} title={p === real ? `${THEMES[p].name} (now)` : THEMES[p].name} aria-pressed={phase === p} onClick={() => setPreview(p === real ? null : { phase: p, during: real })}><Icon size={15} /></button>)}
                </div>
              </div>
            </section>


            <div className="board">
              <section className="card habits">
                <div className="card-head">
                  <div><h2>Habits</h2><p>{done.length} of {habits.length} done</p></div>
                  <div className="trail" aria-hidden="true">
                    {habits.map((h) => <i key={h.id} className={isDone(h, state.logs, today) ? 'on' : ''} style={{ '--c': h.color } as React.CSSProperties} />)}
                  </div>
                  <button className="round add" onClick={() => setPicking(true)} aria-label="Add habit"><Plus size={18} /></button>
                </div>
                <div className="tiles">
                  {habits.map((h, i) => (
                    <HabitTile
                      key={h.id}
                      habit={h}
                      variant={i}
                      value={liveValue(h)}
                      streak={streaks.get(h.id)!.streak}
                      running={state.timer?.habitId === h.id}
                      onValue={(v) => {
                        if (state.timer?.habitId === h.id) store.stopTimer()
                        store.setValue(h.id, today, v)
                      }}
                      onTimer={() => (state.timer?.habitId === h.id ? store.stopTimer() : store.startTimer(h.id))}
                      onEdit={() => setEditing(h)}
                    />
                  ))}
                  <button className="plant-more" onClick={() => setPicking(true)}><Sprout size={20} />Plant another</button>
                </div>
              </section>

              <div className="side">
                {water && <WaterCard amount={valueOn(state.logs, water.id, today)} goal={water.target} onChange={(n) => store.setValue(water.id, today, n)} />}
                <MoodCard store={store} today={today} />
              </div>

              <TopThree store={store} today={today} />
              <Schedule store={store} today={today} now={now} onOpen={() => { setCalendarView('day'); setSection('calendar') }} />

              <Library store={store} perDay={habit('read')?.target ?? 20} onRead={(pages) => addTo('read', pages)} onOpen={() => setSection('library')} />
              <SleepCard store={store} days={week} onSet={(h) => {
                store.patch((s) => ({ sleep: { ...s.sleep, [today]: h } }))
                const sleep = habit('sleep')
                if (sleep) store.setValue(sleep.id, today, h >= 7 ? sleep.target : 0)
              }} />

              <Orchard xp={weekXp} xpToday={xpToday} streak={best} daysOff={daysOff} />
              <Breathe onDone={(m) => addTo('mind', m)} />
              <Balance habits={habits} logs={state.logs} days={week} />
              <Consistency habits={habits} logs={state.logs} today={today} />

              <GoalsCard store={store} onOpen={() => setSection('goals')} />
              <VisionCard store={store} />
              <Countdown store={store} today={today} />
            </div>
          </>
        )}
      </main>

      <Toasts />
      {picking && <TrackerLibrary habits={habits} onAdd={store.saveHabit} onRemove={store.removeHabit} onClose={() => setPicking(false)} onCustom={() => { setPicking(false); setEditing('new') }} />}
      {editing && <HabitEditor habit={editing === 'new' ? null : editing} onSave={store.saveHabit} onDelete={store.removeHabit} onClose={() => setEditing(null)} />}
      {dialog === 'quick' && <QuickAdd store={store} today={today} onClose={() => setDialog(null)} />}
      {dialog === 'settings' && (
        <Modal title="Settings" onClose={() => setDialog(null)}>
          <form method="dialog">
            <label>Your name<input value={state.name} maxLength={24} onChange={(e) => store.patch({ name: e.target.value })} /></label>
            <label>Books to read this year<input type="number" min={1} value={state.readingGoal} onChange={(e) => store.patch({ readingGoal: Math.max(1, Number(e.target.value) || 1) })} /></label>
            {hasSamples && <button type="button" className="danger" onClick={store.clearSamples}>Remove example tasks, events, books, goals and wishes</button>}
            <footer><span /><button className="primary">Done</button></footer>
          </form>
          <SyncPanel sync={sync} />
        </Modal>
      )}
    </div>
  )
}

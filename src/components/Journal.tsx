import { BatteryMedium, ChevronLeft, ChevronRight, Feather, Heart } from 'lucide-react'
import { useState } from 'react'
import { addDays } from '../lib/dates'
import { entryDays } from '../lib/journal'
import { lastDays } from '../lib/state'
import { Store } from '../lib/store'
import { Face, FaceGradient, FACES } from './cards/Day'
import { Jar, LetGo, Nudge, Streak } from './JournalExtras'

const PROMPTS = ['A small moment you enjoyed...', 'Someone you appreciate...', 'Something you did well...']

const FEELINGS = ['Calm', 'Happy', 'Grateful', 'Proud', 'Excited', 'Hopeful', 'Tired', 'Stressed', 'Anxious', 'Lonely', 'Restless', 'Unwell']

const nice = (day: string, options: Intl.DateTimeFormatOptions) => new Date(`${day}T12:00`).toLocaleDateString('en-GB', options)

export default function Journal({ store, today }: { store: Store; today: string }) {
  const [picked, setPicked] = useState<string | null>(null)
  const day = picked && picked < today ? picked : today
  const { state } = store
  const mood = state.mood[day] ?? {}
  const entry = state.journal[day] ?? { good: ['', '', ''], mind: '' }
  const entries = entryDays(state)

  const setMood = (p: { face?: number; energy?: number }) => store.patch((s) => ({ mood: { ...s.mood, [day]: { ...s.mood[day], ...p } } }))
  const write = (p: { good?: string[]; mind?: string; tags?: string[] }) =>
    store.patch((s) => ({ journal: { ...s.journal, [day]: { ...(s.journal[day] ?? { good: ['', '', ''], mind: '' }), ...p, updatedAt: Date.now() } } }))

  return (
    <div className="journal">
      <header>
        <small>Journal</small>
        <h1>How are you, really?</h1>
        <p>{entries.length ? `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} so far. ` : ''}Two minutes a day is plenty.</p>
      </header>
      <FaceGradient />

      <aside>
        <Streak state={state} today={today} onPick={setPicked} />
        <Jar journal={state.journal} />
        <LetGo />
      </aside>

      <section className="card entry">
        <div className="entry-day">
          <div><small>{day === today ? 'Today' : day === addDays(today, -1) ? 'Yesterday' : nice(day, { year: 'numeric' })}</small><h2>{nice(day, { weekday: 'long', day: 'numeric', month: 'long' })}</h2></div>
          <button onClick={() => setPicked(addDays(day, -1))} aria-label="Previous day"><ChevronLeft size={18} /></button>
          <button onClick={() => setPicked(addDays(day, 1))} disabled={day === today} aria-label="Next day"><ChevronRight size={18} /></button>
        </div>

        <h3>How are you feeling?</h3>
        <div className="faces">
          {FACES.map(([mouth, label], i) => <button key={label} aria-pressed={mood.face === i} onClick={() => setMood({ face: i })}><Face mouth={mouth} />{label}</button>)}
        </div>

        <h3>What's in the mix?</h3>
        <div className="chips">
          {FEELINGS.map((f) => {
            const on = entry.tags?.includes(f) ?? false
            return <button key={f} aria-pressed={on} onClick={() => write({ tags: on ? entry.tags!.filter((t) => t !== f) : [...(entry.tags ?? []), f] })}>{f}</button>
          })}
        </div>

        <h3>Energy</h3>
        <label className="energy"><span><BatteryMedium size={15} /> How's your energy?</span><input type="range" min={0} max={100} value={mood.energy ?? 50} onChange={(e) => setMood({ energy: Number(e.target.value) })} /></label>

        <h3><Heart size={15} /> Three good things</h3>
        <ol>
          {PROMPTS.map((prompt, i) => (
            <li key={i}>
              <span>{i + 1}</span>
              <input value={entry.good[i]} placeholder={prompt} aria-label={`Good thing ${i + 1}`} maxLength={160} onChange={(e) => write({ good: entry.good.map((g, n) => (n === i ? e.target.value : g)) })} />
            </li>
          ))}
        </ol>

        <h3><Feather size={15} /> On your mind</h3>
        <Nudge onUse={(q) => {
          write({ mind: `${entry.mind.trim() ? `${entry.mind.trim()}\n\n` : ''}${q}\n` })
          setTimeout(() => {
            const box = document.querySelector<HTMLTextAreaElement>('.entry textarea')
            box?.focus()
            box?.setSelectionRange(box.value.length, box.value.length)
          })
        }} />
        <textarea value={entry.mind} placeholder="Write freely. Nobody else will read this." aria-label="On your mind" rows={6} onChange={(e) => write({ mind: e.target.value })} />
        <span className="word-count">{entry.mind.trim() ? entry.mind.trim().split(/\s+/).length : 0} words · saved as you type</span>
      </section>

      <aside>
        <section className="card">
          <h2>Last 30 days</h2>
          <p>One square a day, warmer when you felt better</p>
          <div className="moods">
            {lastDays(today, 30).map((d) => {
              const face = state.mood[d]?.face
              const label = `${nice(d, { day: 'numeric', month: 'short' })}: ${face === undefined ? 'no mood' : FACES[face][1]}`
              return <button key={d} className={d === day ? 'picked' : ''} style={face === undefined ? undefined : { background: `color-mix(in srgb, var(--accent) ${20 + face * 20}%, var(--empty))` }} onClick={() => setPicked(d)} aria-label={label} title={label} />
            })}
          </div>
        </section>
        <section className="card past">
          <h2>Past entries</h2>
          {entries.filter((d) => d !== today).length === 0 && <p>Your earlier days will collect here.</p>}
          {entries.filter((d) => d !== today).slice(0, 8).map((d) => {
            const face = state.mood[d]?.face
            const line = state.journal[d]?.mind.trim() || state.journal[d]?.good.find((g) => g.trim()) || (face === undefined ? '' : `Felt ${FACES[face][1].toLowerCase()}`)
            return (
              <button key={d} aria-current={d === day} onClick={() => setPicked(d)}>
                {face === undefined ? <Feather size={20} /> : <Face mouth={FACES[face][0]} />}
                <span><b>{nice(d, { weekday: 'short', day: 'numeric', month: 'short' })}</b><em>{line}</em></span>
              </button>
            )
          })}
        </section>
      </aside>
    </div>
  )
}

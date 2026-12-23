import { Flame, Shuffle, Sparkles, Wind } from 'lucide-react'
import { useState } from 'react'
import { addDays } from '../lib/dates'
import { checkedIn, streak } from '../lib/journal'
import { State } from '../lib/state'

const nice = (day: string) => new Date(`${day}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const PAPERS = ['#f2c14e', '#e58f7b', '#8fb996', '#8fa8d8', '#c39bd3', '#f0a8bd']

/** Every good thing you have written drops into the jar as a folded note. */
export function Jar({ journal }: { journal: State['journal'] }) {
  const notes = Object.keys(journal).sort().flatMap((day) => journal[day].good.map((text, i) => ({ key: `${day}-${i}`, day, text: text.trim() })).filter((n) => n.text))
  const [drawn, setDrawn] = useState<{ n: number; text: string; day: string } | null>(null)
  const pull = () => {
    if (!notes.length) return
    let pick = notes[Math.floor(Math.random() * notes.length)]
    if (notes.length > 1) while (pick.text === drawn?.text) pick = notes[Math.floor(Math.random() * notes.length)]
    setDrawn({ n: (drawn?.n ?? 0) + 1, text: pick.text, day: pick.day })
  }
  return (
    <section className="card jar">
      <h2>Good things jar</h2>
      <p>{notes.length ? `${notes.length} saved. Shake it on a hard day.` : 'Write a good thing and it drops in here.'}</p>
      <button key={drawn?.n ?? 0} className={`glass ${drawn ? 'shook' : ''}`} onClick={pull} aria-label="Shake the jar and pull a memory out" disabled={!notes.length}>
        <svg viewBox="0 0 160 180" aria-hidden="true">
          <rect x="44" y="6" width="72" height="18" rx="6" fill="#b58a63" />
          <path d="M48 24h64v10c22 8 32 22 32 40v76c0 16-10 24-26 24H42c-16 0-26-8-26-24V74c0-18 10-32 32-40Z" className="shell" />
          {notes.slice(-36).map((n, i) => (
            <g key={n.key} transform={`translate(${34 + (i % 6) * 18 + (Math.floor(i / 6) % 2) * 6} ${160 - Math.floor(i / 6) * 15}) rotate(${((i * 47) % 50) - 25})`}>
              <rect className="note" x="-9" y="-6" width="18" height="12" rx="3" fill={PAPERS[i % PAPERS.length]} />
            </g>
          ))}
          <path d="M28 82v64" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".5" />
        </svg>
      </button>
      {drawn && <blockquote key={drawn.n}>“{drawn.text}”<cite>{nice(drawn.day)}</cite></blockquote>}
    </section>
  )
}

/** A place for a worry that is never saved: it drifts off and is gone. */
export function LetGo() {
  const [text, setText] = useState('')
  const [leaving, setLeaving] = useState('')
  return (
    <section className="card letgo">
      <h2>Let it go</h2>
      <p>Type what is weighing on you. It is never saved.</p>
      <div className="sky">
        <textarea value={text} rows={3} placeholder="I keep thinking about..." aria-label="Something to let go" maxLength={200} onChange={(e) => setText(e.target.value)} />
        {leaving && (
          <div className="away" aria-hidden="true" onAnimationEnd={(e) => e.target === e.currentTarget && setLeaving('')}>
            {leaving.split(' ').map((word, i) => <span key={i} style={{ animationDelay: `${i * 0.08}s`, '--x': `${((i * 37) % 80) - 40}px` } as React.CSSProperties}>{word}</span>)}
          </div>
        )}
      </div>
      <button className="primary blow" disabled={!text.trim() || !!leaving} onClick={() => { setLeaving(text.trim()); setText('') }}><Wind size={15} /> Let it drift away</button>
    </section>
  )
}

const NUDGES = [
  'What made you smile today?', 'What drained you, and what filled you back up?', 'Who were you glad to hear from?', 'What would make tomorrow a little easier?',
  'What did you learn about yourself this week?', 'What are you looking forward to?', 'What can you forgive yourself for?', 'Describe one sound, smell or taste from today.',
  'What did you avoid, and why?', 'If today had a title, what would it be?',
]

export function Nudge({ onUse }: { onUse: (question: string) => void }) {
  const [n, setN] = useState(() => new Date().getDate() % NUDGES.length)
  return (
    <div className="nudge">
      <Sparkles size={16} />
      <span key={n}>{NUDGES[n]}</span>
      <button onClick={() => setN((n + 1) % NUDGES.length)} aria-label="Another question" title="Another question"><Shuffle size={15} /></button>
      <button className="use" onClick={() => onUse(NUDGES[n])}>Answer it</button>
    </div>
  )
}

export function Streak({ state, today, onPick }: { state: State; today: string; onPick: (day: string) => void }) {
  const run = streak(state, today)
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  return (
    <section className="card streak-card">
      <div className="flame"><Flame size={26} /><b key={run}>{run}</b></div>
      <div>
        <h2>{run === 1 ? 'day' : 'days'} in a row</h2>
        <p>{checkedIn(state, today) ? 'Today is in. Lovely.' : 'Check in today to keep it going.'}</p>
      </div>
      <div className="week-dots">
        {week.map((d) => (
          <button key={d} className={checkedIn(state, d) ? 'on' : ''} onClick={() => onPick(d)} aria-label={`Open ${nice(d)}`}>
            <i />{new Date(`${d}T12:00`).toLocaleDateString('en-GB', { weekday: 'narrow' })}
          </button>
        ))}
      </div>
    </section>
  )
}

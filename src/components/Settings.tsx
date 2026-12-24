import { Download, Upload } from 'lucide-react'
import { ChangeEvent, FormEvent, ReactNode, useState } from 'react'
import { restore } from '../lib/backup'
import { dayKey } from '../lib/dates'
import { fresh, State } from '../lib/state'
import { Store } from '../lib/store'
import { toast } from './Toasts'
import { Sync } from './useSync'
import { ask } from './Confirm'

const LOOKS: [State['look'], string, string][] = [
  ['auto', 'Follow the day', 'linear-gradient(135deg, #9fb8e0, #fbe0cc 35%, #6eabdc 55%, #f5a679 75%, #121a3b)'],
  ['dawn', 'Sage Morning', 'linear-gradient(#9fb8e0, #fbe0cc 55%, #5d8560 56%)'],
  ['day', 'Mocha Cream', 'linear-gradient(#6eabdc, #eaf3ea 55%, #578c5b 56%)'],
  ['dusk', 'Blush', 'linear-gradient(#5a5490, #f5a679 55%, #47505c 56%)'],
  ['night', 'Plum Night', 'linear-gradient(#121a3b, #3a4b78 55%, #1c3342 56%)'],
]

function Card({ title, note, area, children }: { title: string; note: string; area?: string; children: ReactNode }) {
  return (
    <section className={area ? `card set-${area}` : 'card'}>
      <h2>{title}</h2>
      <p>{note}</p>
      {children}
    </section>
  )
}

/** A number is saved when you leave the box, so half-typed values never count. */
function Amount({ label, value, min, onSave }: { label: string; value: number; min: number; onSave: (n: number) => void }) {
  return (
    <label>{label}
      <input key={value} type="number" min={min} inputMode="numeric" defaultValue={value || ''}
        onBlur={(e) => { const n = Math.round(Number(e.target.value)); if (e.target.value && n >= min) onSave(n); else e.target.value = String(value || '') }} />
    </label>
  )
}

function Password({ sync }: { sync: Sync }) {
  const [password, setPassword] = useState('')
  const [said, setSaid] = useState('')
  const save = async (e: FormEvent) => {
    e.preventDefault()
    const problem = await sync.changePassword(password)
    setSaid(problem || 'Password saved.')
    if (!problem) setPassword('')
  }
  return (
    <form onSubmit={save}>
      <label>New password<input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      {said && <p role="status">{said}</p>}
      <button className="set-button">Save password</button>
    </form>
  )
}

/** Wipes the planner on every device, after the word is typed. */
function StartOver({ store }: { store: Store }) {
  const [word, setWord] = useState('')
  const clear = (e: FormEvent) => {
    e.preventDefault()
    if (word.trim().toLowerCase() !== 'delete') return
    store.patch(() => ({ ...fresh(), resetAt: Date.now() }))
    setWord('')
    toast('Planner cleared', 'A fresh start')
  }
  return (
    <form onSubmit={clear}>
      <label>Type DELETE to confirm<input value={word} autoCapitalize="characters" autoComplete="off" onChange={(e) => setWord(e.target.value)} /></label>
      <button className="set-button set-danger" disabled={word.trim().toLowerCase() !== 'delete'}>Delete everything</button>
    </form>
  )
}

interface Props { store: Store; sync?: Sync }

export default function Settings({ store, sync }: Props) {
  const { state, patch } = store

  const download = () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }))
    link.download = `slowdays-backup-${dayKey()}.json`
    link.click()
    URL.revokeObjectURL(link.href)
  }
  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      restore(state, text, Date.now())
      if (!(await ask('Restore this backup?', 'Everything in it comes back. Settings are replaced by the ones in the file.', 'Restore', false))) return
      patch((s) => restore(s, text, Date.now()))
      toast('Backup restored', file.name)
    } catch {
      toast('That file did not open', 'Choose a Slowdays backup')
    }
  }

  return (
    <div className="set-page">
      <header>
        <small>Settings</small>
        <h1>Make it yours</h1>
      </header>

      <div className="set-grid">
        {sync && (
          <section className="card set-account">
            <i aria-hidden="true">{(state.name || sync.email)[0]?.toUpperCase()}</i>
            <div>
              <h2>{state.name || 'Your account'}</h2>
              <p>{sync.email}</p>
              <p role="status">{sync.status || 'Syncing…'}</p>
            </div>
            <button type="button" className="set-button" onClick={sync.syncNow}>Sync now</button>
            <button type="button" className="set-button" onClick={sync.signOut}>Sign out</button>
          </section>
        )}

        <Card title="Look" note="The colours and sky of the whole planner." area="look">
          <div className="set-looks">
            {LOOKS.map(([id, name, sky]) => (
              <button type="button" key={id} aria-pressed={state.look === id} onClick={() => patch({ look: id })}>
                <i style={{ background: sky }} />{name}
              </button>
            ))}
          </div>
        </Card>

        <Card title="About you" note="Used on your home screen and vision board.">
          <label>Your name<input value={state.name} maxLength={24} autoComplete="given-name" onChange={(e) => patch({ name: e.target.value })} /></label>
          <label>Your word for 2027<input value={state.word} maxLength={20} placeholder="Gentle" onChange={(e) => patch({ word: e.target.value })} /></label>
        </Card>

        <Card title="Targets" note="What the Library and Money pages measure against.">
          <Amount label="Books to read this year" value={state.readingGoal} min={1} onSave={(readingGoal) => patch({ readingGoal })} />
          <Amount label="Monthly budget (₹)" value={state.budget} min={1} onSave={(budget) => patch({ budget })} />
        </Card>

        <Card title="Countdown" note="The day counted down to on your home screen." area="countdown">
          <label>Name<input value={state.countdown.title} maxLength={24} onChange={(e) => patch({ countdown: { ...state.countdown, title: e.target.value } })} /></label>
          <label>Date<input type="date" value={state.countdown.date} onChange={(e) => e.target.value && patch({ countdown: { ...state.countdown, date: e.target.value } })} /></label>
        </Card>

        <Card title="Backup" note="Keep a copy of your planner as a file, or bring one back." area="backup">
          <button type="button" className="set-button" onClick={download}><Download size={15} /> Download backup</button>
          <label className="set-button set-file"><Upload size={15} /> Restore from file<input type="file" accept="application/json,.json" onChange={upload} /></label>
          <p>The file is not locked, so keep it somewhere private.</p>
        </Card>

        {sync && <Card title="Password" note="Set or change the password for signing in by email." area="password"><Password sync={sync} /></Card>}

        <Card title="Start over" note="Deletes every habit, book, note and entry, on all your devices. It cannot be undone." area="over">
          <StartOver store={store} />
        </Card>
      </div>
    </div>
  )
}

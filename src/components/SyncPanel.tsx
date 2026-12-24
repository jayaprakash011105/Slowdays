import { FormEvent, useState } from 'react'
import { Sync } from './useSync'

export default function SyncPanel({ sync }: { sync: Sync }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const [joining, setJoining] = useState(false)
  if (!sync.available) return null

  if (sync.email) {
    return (
      <section className="sync">
        <b>Sync is on</b>
        <p className="hint">{sync.email}. {sync.status || 'Syncing…'}</p>
        <div><button type="button" onClick={sync.syncNow}>Sync now</button><button type="button" onClick={sync.signOut}>Sign out</button></div>
      </section>
    )
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setProblem(await (joining ? sync.signUp : sync.signIn)(email.trim(), password))
    setBusy(false)
    setPassword('')
  }
  return (
    <form className="sync" onSubmit={submit}>
      <b>Sync your phone and laptop</b>
      <label>Email<input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label>Password<input type="password" required autoComplete={joining ? 'new-password' : 'current-password'} minLength={joining ? 8 : undefined} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      {problem && <p className="hint" role="alert">{problem}</p>}
      <div>
        <button type="button" onClick={() => { setJoining(!joining); setProblem('') }}>{joining ? 'I already have an account' : 'Create an account'}</button>
        <button className="primary" disabled={busy}>{busy ? 'One moment…' : joining ? 'Create account' : 'Sign in'}</button>
      </div>
    </form>
  )
}

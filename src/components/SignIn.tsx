import { FormEvent, useEffect, useState } from 'react'
import { cloud } from '../lib/cloud'
import Scene, { phaseFor } from './Scene'

const THEMES = { dawn: 'sage', day: 'mocha', dusk: 'blush', night: 'plum' }

/** Google sends a refusal back in the address. */
const refused = () => new URLSearchParams(location.hash.slice(1) || location.search).get('error_description') ?? ''

export default function SignIn() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [problem, setProblem] = useState(refused)
  const [busy, setBusy] = useState(false)
  const [joining, setJoining] = useState(false)
  const phase = phaseFor(new Date().getHours())
  useEffect(() => { document.documentElement.dataset.theme = THEMES[phase] }, [phase])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setProblem('')
    const who = { email: email.trim(), password }
    const { data, error } = joining ? await cloud!.auth.signUp(who) : await cloud!.auth.signInWithPassword(who)
    setBusy(false)
    setPassword('')
    setProblem(error?.message ?? (data.session ? '' : 'Check your email to confirm the account, then sign in.'))
  }
  const google = async () => {
    const { error } = await cloud!.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin } })
    if (error) setProblem(error.message)
  }

  return (
    <main className={`auth hero ${phase}`}>
      <Scene phase={phase} narrow={matchMedia('(max-width: 700px)').matches} />
      <section className="card auth-card">
        <h1>Slowdays</h1>
        <p className="hint">{joining ? 'Make your own planner for 2027.' : 'Sign in to open your planner.'}</p>
        {!cloud ? <p role="alert">Sign-in is not set up on this copy of the app.</p> : (
          <>
            <button type="button" className="auth-google" onClick={google}>
              <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.1 5.3-4.6 6.9l7.4 5.8c4.4-4 6.9-10 6.9-17.1z" /><path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-7.9-6.2a24 24 0 0 0 0 21.6z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.9 2.3-8.5 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.2C6.5 42.6 14.6 48 24 48z" /></svg>
              Continue with Google
            </button>
            <p className="auth-or"><span>or</span></p>
            <form onSubmit={submit}>
              <label>Email<input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
              <label>Password<input type="password" required autoComplete={joining ? 'new-password' : 'current-password'} minLength={joining ? 8 : undefined} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
              {problem && <p className="hint" role="alert">{problem}</p>}
              <button className="primary" disabled={busy}>{busy ? 'One moment…' : joining ? 'Create account' : 'Sign in'}</button>
            </form>
            <button type="button" className="auth-switch" onClick={() => { setJoining(!joining); setProblem('') }}>{joining ? 'I already have an account' : 'Create an account'}</button>
          </>
        )}
      </section>
    </main>
  )
}

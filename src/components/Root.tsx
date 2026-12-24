import { Sprout } from 'lucide-react'
import App from '../App'
import { cloud } from '../lib/cloud'
import { useStore } from '../lib/store'
import SignIn from './SignIn'
import { signOut, useAuth, User } from './useAuth'
import { useSync } from './useSync'

function Account({ user }: { user: User }) {
  const store = useStore()
  const sync = useSync(store, user)
  if (sync.ready) return <App store={store} sync={sync} />
  return (
    <main className="auth">
      <section className="card auth-card">
        <h1>Slowdays</h1>
        {!sync.status && <Sprout className="auth-sprout" size={28} aria-hidden="true" />}
        <p className="hint" role="status">{sync.status || 'Opening your planner…'}</p>
        {/* Only offered once loading has failed, so they do not flash past on a normal sign-in. */}
        {sync.status && <div className="auth-wait"><button type="button" onClick={sync.syncNow}>Try again</button><button type="button" onClick={signOut}>Sign out</button></div>}
      </section>
    </main>
  )
}

/** Only used while developing without a database. */
function Offline() {
  return <App store={useStore()} />
}

/** Nothing of a planner is shown until someone has signed in. */
export default function Root() {
  const user = useAuth()
  if (user === undefined) return null
  if (user) return <Account key={user.id} user={user} />
  return !cloud && import.meta.env.DEV ? <Offline /> : <SignIn />
}

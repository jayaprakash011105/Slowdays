import { Sync } from './useSync'

export default function SyncPanel({ sync }: { sync: Sync }) {
  return (
    <section className="sync">
      <b>Your account</b>
      <p className="hint">{sync.email}. {sync.status || 'Syncing…'}</p>
      <div><button type="button" onClick={sync.syncNow}>Sync now</button><button type="button" onClick={sync.signOut}>Sign out</button></div>
    </section>
  )
}

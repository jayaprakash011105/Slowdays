import { Check, ChevronLeft, ChevronRight, ImagePlus, Pencil, Play, Plus, Trash2, Undo2, X } from 'lucide-react'
import { CSSProperties, FormEvent, useEffect, useState } from 'react'
import { CATEGORIES } from '../lib/goals'
import { live, Vision } from '../lib/state'
import { Store } from '../lib/store'
import { AREA_ICONS, Picker } from './Goals'
import Modal from './Modal'
import Picture, { SCENES, shrink } from './Picture'
import VisionCanvas from './VisionCanvas'
import { toast } from './Toasts'

const MONTHS = Array.from({ length: 12 }, (_, i) => ({ value: `2027-${String(i + 1).padStart(2, '0')}`, label: new Date(2027, i, 1).toLocaleDateString('en-GB', { month: 'long' }) }))
const areaOf = (v: Vision) => CATEGORIES.find((c) => c.id === v.area)
const colorOf = (v: Vision) => areaOf(v)?.color ?? (v.color || '#a98a6a')
/** Sticky note colours. */
const PAPERS = ['#ffe28a', '#ffc2b5', '#bfe3c6', '#bcd9f5', '#dccbf2']
const monthName = (by?: string) => MONTHS.find((m) => m.value === by)?.label

function PinForm({ store, vision, onClose }: { store: Store; vision: Partial<Vision>; onClose: () => void }) {
  const [draft, setDraft] = useState<Partial<Vision>>(() => ({ title: '', note: '', area: 'growth', scene: 0, ...vision }))
  const set = (extra: Partial<Vision>) => setDraft((d) => ({ ...d, ...extra }))
  const isNote = draft.kind === 'note'
  const paper = PAPERS.includes(draft.color ?? '') ? draft.color! : PAPERS[0]
  const save = (e: FormEvent) => {
    e.preventDefault()
    const title = draft.title!.trim()
    if (!title) return
    const own = isNote ? { kind: 'note' as const, color: paper, note: '', area: undefined, by: undefined, photo: undefined, scene: undefined }
      : { note: draft.note!.trim(), color: CATEGORIES.find((c) => c.id === draft.area)!.color }
    store.put('visions', { ...draft, ...own, id: draft.id ?? crypto.randomUUID(), title, updatedAt: 0 } as Vision)
    toast(vision.id ? 'Pin updated' : 'Pinned', title)
    onClose()
  }
  const upload = async (file?: File) => {
    if (!file) return
    try {
      set({ photo: await shrink(file) })
    } catch {
      toast('That picture could not be opened', file.name)
    }
  }

  return (
    <Modal title={isNote ? (vision.id ? 'Edit note' : 'Stick a note') : vision.id ? 'Edit pin' : 'Pin a wish'} onClose={onClose}>
      <form onSubmit={save}>
        {!vision.id && (
          <div className="tabs" role="group" aria-label="Kind of pin">
            {([[undefined, 'Picture'], ['note', 'Sticky note']] as const).map(([kind, label]) => <button type="button" key={label} aria-pressed={draft.kind === kind} onClick={() => set({ kind, title: '' })}>{label}</button>)}
          </div>
        )}
        {isNote ? (
          <>
            <textarea className="vb-write" style={{ background: paper }} required autoFocus maxLength={140} rows={5} aria-label="Note" placeholder="Write your note" value={draft.title} onChange={(e) => set({ title: e.target.value })} />
            <div className="vb-papers" role="group" aria-label="Note colour">
              {PAPERS.map((c, i) => <button type="button" key={c} style={{ background: c }} aria-label={`Colour ${i + 1}`} aria-pressed={paper === c} onClick={() => set({ color: c })} />)}
            </div>
          </>
        ) : (
          <>
            <label>What do you want?<input required autoFocus maxLength={60} placeholder="A week by the sea" value={draft.title} onChange={(e) => set({ title: e.target.value })} /></label>
            <label>Next step, or why it matters<input maxLength={140} placeholder="Start saving in January" value={draft.note} onChange={(e) => set({ note: e.target.value })} /></label>
            <div className="vb-pick" role="group" aria-label="Picture">
              {SCENES.map((s, i) => (
                <button type="button" key={s.name} title={s.name} aria-label={s.name} aria-pressed={!draft.photo && draft.scene === i} onClick={() => set({ scene: i, photo: undefined })}>
                  <svg viewBox="0 0 80 80" aria-hidden="true">{s.art}</svg>
                </button>
              ))}
              <label className={draft.photo ? 'on' : ''} title="Use your own photo">
                {draft.photo ? <img src={draft.photo} alt="Your photo" /> : <ImagePlus size={18} />}
                <input type="file" accept="image/*" aria-label="Use your own photo" onChange={(e) => upload(e.target.files?.[0])} />
              </label>
            </div>
            <Picker label="Area" value={draft.area!} onPick={(area) => set({ area })}
              choices={CATEGORIES.map((c) => ({ value: c.id, label: c.label, color: c.color, Icon: AREA_ICONS[c.icon as keyof typeof AREA_ICONS] ?? AREA_ICONS.care }))} />
            <Picker label="By when" value={draft.by ?? ''} onPick={(by) => set({ by: by || undefined })}
              choices={[{ value: '', label: 'Some time in 2027', color: '#a98a6a', Icon: Plus }, ...MONTHS.map((m) => ({ ...m, color: '#a98a6a', Icon: ChevronRight }))]} />
          </>
        )}
        <footer><span /><button type="button" onClick={onClose}>Cancel</button><button className="primary">Save</button></footer>
      </form>
    </Modal>
  )
}

/** The pins one at a time, large and slow, to sit with for a minute. */
function Dream({ visions, onClose }: { visions: Vision[]; onClose: () => void }) {
  const [at, setAt] = useState(0)
  const go = (by: number) => setAt((n) => (n + by + visions.length) % visions.length)
  useEffect(() => {
    const next = setTimeout(() => go(1), 5000)
    return () => clearTimeout(next)
  }, [at])
  const v = visions[at]
  return (
    <Modal title="Sit with your year" className="vb-dream" onClose={onClose}>
      <figure key={`${v.id} ${at}`}>
        <div><Picture vision={v} /></div>
        <figcaption><b>{v.title}</b>{v.note && <span>{v.note}</span>}{v.by && <small>by {monthName(v.by)}</small>}</figcaption>
      </figure>
      <div className="vb-nav">
        <button onClick={() => go(-1)} aria-label="Previous"><ChevronLeft size={18} /></button>
        <small>{at + 1} of {visions.length}</small>
        <button onClick={() => go(1)} aria-label="Next"><ChevronRight size={18} /></button>
        <button onClick={onClose} aria-label="Close"><X size={18} /></button>
      </div>
    </Modal>
  )
}

export default function VisionBoard({ store, today }: { store: Store; today: string }) {
  const [editing, setEditing] = useState<Partial<Vision> | null>(null)
  const [flipped, setFlipped] = useState<string | null>(null)
  const [dropping, setDropping] = useState<string | null>(null)
  const [show, setShow] = useState<'all' | 'waiting' | 'true'>('all')
  const [dreaming, setDreaming] = useState(false)
  const [stamped, setStamped] = useState<string | null>(null)

  const visions = live(store.state.visions)
  const wishes = visions.filter((v) => !v.kind)
  const came = wishes.filter((v) => v.done).length
  // Notes aren't wishes, so they step aside while the wishes are being filtered.
  const shown = show === 'all' ? visions : wishes.filter((v) => (show === 'true') === !!v.done)

  const toggle = (v: Vision) => {
    store.put('visions', { ...v, done: v.done ? undefined : today })
    setStamped(v.done ? null : v.id)
    setFlipped(null)
    if (!v.done) toast('It came true', v.title)
  }

  return (
    <div className="vb-page">
      <header>
        <div>
          <small>Vision board</small>
          <h1>The year you're making</h1>
          <p>{wishes.length ? `${came} of ${wishes.length} came true` : 'Pin something you want.'}</p>
        </div>
        <button className="vb-play" disabled={!wishes.length} onClick={() => setDreaming(true)}><Play size={14} /> Sit with it</button>
        <button className="primary add-event" onClick={() => setEditing({})}><Plus size={16} /> Pin</button>
      </header>

      <label className="card vb-word">
        <span>My word for 2027</span>
        <input maxLength={20} placeholder="Gentle" value={store.state.word} onChange={(e) => store.patch({ word: e.target.value })} />
        <i aria-hidden="true"><b style={{ width: `${wishes.length ? (came / wishes.length) * 100 : 0}%` }} /></i>
      </label>

      <div className="vb-filters">
        <div className="tabs" role="group" aria-label="Show">
          {([['all', 'All'], ['waiting', 'Still to come'], ['true', 'Came true']] as const).map(([id, label]) => <button key={id} aria-pressed={show === id} onClick={() => setShow(id)}>{label}</button>)}
        </div>
      </div>

      <small className="vb-hint">Drag a card to move it. Drag from its pin to another card to join them; join the same two again to untie them.</small>
      <VisionCanvas
        visions={shown}
        links={store.state.links}
        onLink={(a, b) => store.patch((st) => {
          const rest = st.links.filter(([x, y]) => !((x === a && y === b) || (x === b && y === a)))
          return { links: rest.length < st.links.length ? rest : [...st.links, [a, b]] }
        })}
        className={(v) => ['', v.done ? 'done' : '', flipped === v.id ? 'flipped' : '', stamped === v.id ? 'fresh' : ''].join(' ')}
        onOpen={(id) => setFlipped(id)}
        onMove={(id, x, y) => store.patch((st) => ({ visions: st.visions.map((v) => (v.id === id ? { ...v, x, y, updatedAt: Date.now() } : v)) }))}
        card={(v) => v.kind === 'note' ? (
          <div className="vb-card vb-sticky" style={{ '--c': v.color } as CSSProperties}>
            <button className="vb-front" onClick={(e) => { if (!e.detail) setFlipped(v.id) }} aria-label={`Turn over note: ${v.title}`} inert={flipped === v.id}>
              <span>{v.title}</span>
            </button>
            <div className="vb-back" inert={flipped !== v.id}>
              <button className="vb-close" onClick={() => setFlipped(null)} aria-label="Turn back"><X size={15} /></button>
              <div>
                <button onClick={() => { setEditing(v); setFlipped(null) }}><Pencil size={13} /> Edit</button>
                {dropping === v.id
                  ? <button className="sure" onClick={() => { store.remove('visions', v.id); setDropping(null) }} onBlur={() => setDropping(null)} autoFocus>Delete?</button>
                  : <button onClick={() => setDropping(v.id)}><Trash2 size={13} /> Delete</button>}
              </div>
            </div>
          </div>
        ) : (
          <div className="vb-card" style={{ '--c': colorOf(v) } as CSSProperties}>
            {/* A pointer turns the card through the canvas; this click is for the keyboard. */}
            <button className="vb-front" onClick={(e) => { if (!e.detail) setFlipped(v.id) }} aria-label={`Turn over ${v.title}`} inert={flipped === v.id}>
              <span className="vb-photo"><Picture vision={v} />{v.done && <em>Came true</em>}</span>
              <b>{v.title}</b>
              <small>{v.by ? `${monthName(v.by)} 2027` : 'Some day in 2027'}</small>
            </button>
            <div className="vb-back" inert={flipped !== v.id}>
              <button className="vb-close" onClick={() => setFlipped(null)} aria-label="Turn back"><X size={15} /></button>
              <b>{v.title}</b>
              <p>{areaOf(v)?.label ?? 'A wish'}</p>
              <button className="vb-true" onClick={() => toggle(v)}>{v.done ? <><Undo2 size={14} /> Not yet</> : <><Check size={14} /> It came true</>}</button>
              <div>
                <button onClick={() => { setEditing(v); setFlipped(null) }}><Pencil size={13} /> Edit</button>
                {dropping === v.id
                  ? <button className="sure" onClick={() => { store.remove('visions', v.id); setDropping(null) }} onBlur={() => setDropping(null)} autoFocus>Delete?</button>
                  : <button onClick={() => setDropping(v.id)}><Trash2 size={13} /> Delete</button>}
              </div>
            </div>
          </div>
        )}
      />

      {editing && <PinForm store={store} vision={editing} onClose={() => setEditing(null)} />}
      {dreaming && <Dream visions={shown.some((v) => !v.kind) ? shown.filter((v) => !v.kind) : wishes} onClose={() => setDreaming(false)} />}
    </div>
  )
}

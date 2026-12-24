import { ArrowUpRight, BookOpen, Plus, Trash2, X } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { addDays, dayKey } from '../../lib/dates'
import { Book, live } from '../../lib/state'
import { Store } from '../../lib/store'
import { BookOpening } from '../BookOpening'
import Modal, { FormModal } from '../Modal'
import { finishedIn, statusOf, withPage } from '../../lib/books'
import { spineAt } from '../../lib/shelf'
import { toast } from '../Toasts'
import { usePageTurns } from '../usePageTurns'
import { ask } from '../Confirm'

export const COLORS = ['#2f6591', '#d9a83c', '#6d2740', '#22262f', '#b9813a', '#a84a45', '#2f5540', '#85a894', '#e8dfcb', '#8a7ab5']

type OpenBookProps = { book: Book; perDay: number; onChange: (b: Book) => void; onRemove: () => void; onClose: () => void }

/** Plays the opening first when we know where the book was tapped, then shows the pages. */
export function OpenBook({ from, art = 0, ...props }: OpenBookProps & { from?: DOMRect; art?: number }) {
  const [ready, setReady] = useState(() => !from || matchMedia('(prefers-reduced-motion: reduce)').matches)
  if (ready || !from) return <Spread {...props} />
  return <BookOpening book={props.book} from={from} ink={ink(props.book.color)} art={<Art i={art} />} onDone={() => setReady(true)} />
}

function Spread({ book, perDay, onChange, onRemove, onClose }: OpenBookProps) {
  const left = book.pages - book.page
  const finish = new Date(`${addDays(dayKey(), Math.ceil(left / perDay))}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })
  // Pages flip over as the number moves: forward right to left, backward the other way.
  const { canvas, turn } = usePageTurns()
  const turnedAt = useRef(0)
  const set = (page: number) => {
    const next = Math.min(book.pages, Math.max(0, page))
    if (next === book.page) return
    // A drag sends many small steps; space the sheets out so each can be seen.
    if (Date.now() - turnedAt.current > 230) {
      turnedAt.current = Date.now()
      turn(next < book.page, Math.abs(next - book.page) >= 10 ? 3 : 1)
    }
    onChange(withPage(book, next, dayKey()))
  }
  return (
    <Modal title={book.title} className="openbook" onClose={onClose}>
      <button className="close" onClick={onClose} aria-label="Close"><X size={16} /></button>
      <div className="page">
        <div className="stamp"><BookOpen size={30} strokeWidth={1.3} />From your library<small>{Math.round((book.page / book.pages) * 100)}% read</small></div>
        <label>What stayed with you?<textarea rows={6} defaultValue={book.note} placeholder="A line, a thought, a person to lend it to." onBlur={(e) => e.target.value !== (book.note ?? '') && onChange({ ...book, note: e.target.value })} /></label>
      </div>
      <div className="page">
        <p className="title">{book.title}</p>
        <small>{book.author}</small>
        <p className="big"><b>{book.page}</b> of {book.pages} pages</p>
        <input type="range" min={0} max={book.pages} value={book.page} onChange={(e) => set(Number(e.target.value))} aria-label="Page you are on" />
        <div className="steps">{[5, 10, 25].map((n) => <button key={n} onClick={() => set(book.page + n)}>+{n}</button>)}</div>
        <p className="eta">{left ? <>{left} pages to go. At {perDay} a day, you finish <b>{finish}</b>.</> : 'Finished. It has a place on your shelf.'}</p>
        <footer>
          {left > 0 && <button className="finish" onClick={() => { set(book.pages); toast('Book finished', book.title) }}>Mark as finished</button>}
          <button className="trash" onClick={async () => (await ask(`Delete “${book.title}”?`, 'It leaves your library for good.')) && onRemove()} aria-label="Remove book"><Trash2 size={15} /></button>
        </footer>
      </div>
      <canvas ref={canvas} className="turns" aria-hidden="true" />
    </Modal>
  )
}

/** Cover art is drawn: leaves, moon over hills, striped sun, arches or waves. */
export const Art = ({ i }: { i: number }) => (
  <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    {i % 5 === 0 && (
      <g>
        <path d="M50 100V30" stroke="#d9bd72" strokeWidth="2.5" />
        {[0, 1, 2, 3, 4].map((k) => <g key={k} fill={k % 2 ? '#8fb0d6' : '#d9bd72'}><path d={`M50 ${90 - k * 13}q-24 0-30-14q22-4 30 14Z`} /><path d={`M50 ${90 - k * 13}q24 0 30-14q-22-4-30 14Z`} /></g>)}
      </g>
    )}
    {i % 5 === 1 && <><circle cx="50" cy="42" r="23" fill="#ffe9a8" />{[48, 55, 61].map((y) => <rect key={y} x="22" y={y} width="56" height="2.5" fill="#c4922f" />)}</>}
    {i % 5 === 2 && <><path d="M54 24a19 19 0 1 0 19 27 16 16 0 0 1-19-27Z" fill="#e8b96a" /><path d="M0 100V80l30-28 24 24 18-16 28 26v14Z" fill="#00000040" /><path d="M0 100 34 70l30 30Z" fill="#ffffff26" />{[[14, 18], [30, 34], [80, 14], [88, 36], [70, 8]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.3" fill="#ffe9a8" />)}</>}
    {i % 5 === 3 && [['#f3b784', 34], ['#8d3b45', 26], ['#f0c46a', 18], ['#8d3b45', 10]].map(([c, r], k) => <path key={k} d={`M${50 - Number(r)} 100V66a${r} ${r} 0 0 1 ${Number(r) * 2} 0v34Z`} fill={String(c)} />)}
    {i % 5 === 4 && ['#ffffff55', '#f2d58a', '#173a5c'].map((c, k) => <path key={c} d={`M0 ${52 + k * 13}q25-16 50 0t50 0v50H0Z`} fill={c} />)}
  </svg>
)

export const ink = (color: string) => (color === '#e8dfcb' ? '#33291f' : '#fff')

/** A spine that turns out to show its cover when pointed at. */
const Spine = ({ book, art, onClick }: { book: Book; art: number; onClick: (e: React.MouseEvent<HTMLElement>) => void }) => (
  <button className="spine" style={{ '--book': book.color, color: ink(book.color), height: `${128 + ((book.title.length * 7) % 22)}px` } as React.CSSProperties} onClick={onClick} aria-label={book.title}>
    <span className="back"><span>{book.title}</span></span>
    <span className="face"><b>{book.title}</b><small>{book.author}</small><Art i={art} /></span>
  </button>
)

/** Turns out one spine at a time, and only when the mouse itself moves. Touch keeps plain taps. */
function turnOut(e: React.PointerEvent<HTMLDivElement>) {
  if (e.pointerType !== 'mouse') return
  const spines = [...e.currentTarget.querySelectorAll<HTMLElement>('.spine')]
  if (!spines.length) return
  const now = spines.findIndex((s) => s.classList.contains('open'))
  const first = spines[0].getBoundingClientRect()
  const next = spineAt(e.clientX - first.left, now, spines.length, parseFloat(getComputedStyle(e.currentTarget).columnGap) || 0)
  if (next === now) return
  spines[now]?.classList.remove('open')
  spines[next]?.classList.add('open')
}
const turnBack = (e: React.PointerEvent<HTMLDivElement>) => e.currentTarget.querySelector('.spine.open')?.classList.remove('open')

export function Library({ store, perDay, onRead, onOpen }: { store: Store; perDay: number; onRead: (pages: number) => void; onOpen: () => void }) {
  const [openId, setOpenId] = useState<string | null>(null)
  const from = useRef<DOMRect>(undefined)
  const openBook = (id: string) => (e: React.MouseEvent<HTMLElement>) => { from.current = e.currentTarget.getBoundingClientRect(); setOpenId(id) }
  const [adding, setAdding] = useState(false)
  const books = live(store.state.books)
  const reading = books.filter((b) => statusOf(b) === 'reading')
  const finished = finishedIn(books, dayKey().slice(0, 4))
  const resting = books.filter((b) => statusOf(b) !== 'reading')
  // The book touched last faces out; the rest share the two shelves.
  const active = [...reading].sort((a, b) => b.updatedAt - a.updatedAt)[0]
  const spines = [...reading.filter((b) => b !== active), ...resting]
  const shelf = useRef<HTMLDivElement>(null)
  const [onTop, setOnTop] = useState(8)
  useLayoutEffect(() => {
    const el = shelf.current
    if (!el) return
    // Room left beside the cover, globe and plant, divided by a spine and its gap.
    const measure = () => setOnTop(Math.max(0, Math.floor((el.clientWidth - 24 - (active ? 133 : 160) - 149) / 43)))
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [!!active])
  const goal = store.state.readingGoal
  const open = books.find((b) => b.id === openId)

  return (
    <section className="card library">
      <header>
        <h2>Library</h2><p>{finished.length} finished this year</p>
        <button className="round" onClick={() => setAdding(true)} aria-label="Add book"><Plus size={17} /></button>
        <button className="round" onClick={onOpen} aria-label="Open library"><ArrowUpRight size={17} /></button>
      </header>
      <div className="shelf" ref={shelf} onPointerMove={turnOut} onPointerLeave={turnBack}>
        {active ? (
          <button className="cover" style={{ background: active.color, color: ink(active.color) }} onClick={openBook(active.id)} aria-label={`Open ${active.title}, page ${active.page} of ${active.pages}`} title={`Page ${active.page} of ${active.pages}`}>
            <i className="ribbon" style={{ height: `${24 + (active.page / active.pages) * 76}px` }} /><b>{active.title}</b><small>{active.author}</small><Art i={books.indexOf(active)} />
          </button>
        ) : (
          <button className="empty" onClick={() => setAdding(true)}>Add the book you're reading</button>
        )}
        {spines.slice(0, onTop).map((b) => <Spine key={b.id} book={b} art={books.indexOf(b) + 2} onClick={openBook(b.id)} />)}
        <svg className="globe" viewBox="0 0 70 90" aria-hidden="true">
          <path d="M18 14a30 30 0 0 0 32 50" fill="none" stroke="#d9ab5c" strokeWidth="4" strokeLinecap="round" />
          <circle cx="40" cy="38" r="23" fill="#5f9fc9" />
          <path d="M28 24q12-8 16 2t-8 12q-8 2-8-14ZM48 40q12-2 12 6t-10 12q-8-4-2-18Z" fill="#8cc47a" />
          <path d="M36 66v14M22 86q14-10 28 0Z" stroke="#d9ab5c" strokeWidth="4" fill="#d9ab5c" />
        </svg>
        <svg className="plant" viewBox="0 0 80 90" aria-hidden="true">
          {[-60, -35, -10, 15, 40, 62].map((a) => <path key={a} d="M40 60Q28 36 40 14 52 36 40 60Z" fill={a % 2 ? '#6fae72' : '#8cc98a'} transform={`rotate(${a} 40 60)`} />)}
          <path d="M22 56h36v8H22ZM25 64h30l-4 26H29Z" fill="#f3e6d3" />
        </svg>
      </div>
      <div className="shelf" onPointerMove={turnOut} onPointerLeave={turnBack}>
        {spines.slice(onTop).map((b) => <Spine key={b.id} book={b} art={books.indexOf(b) + 2} onClick={openBook(b.id)} />)}
        <div className="count">
          <svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="24" fill="none" stroke="#e6dccb" strokeWidth="4" /><circle className="arc" cx="30" cy="30" r="24" fill="none" stroke="#b8434a" strokeWidth="4" pathLength="100" strokeDasharray={`${goal ? Math.min(100, (finished.length / goal) * 100) : 0} 100`} transform="rotate(-90 30 30)" /></svg>
          <b>{finished.length}</b><small>{goal ? `of ${goal} in` : 'read in'} {new Date().getFullYear()}</small>
        </div>
        <svg className="candle" viewBox="0 0 40 80" aria-hidden="true"><circle className="halo" cx="20" cy="22" r="19" fill="#ffcf7a" /><path className="flame" d="M20 8c7 9 5 18 0 18s-7-9 0-18Z" fill="#ffc45e" /><rect x="10" y="30" width="20" height="48" rx="3" fill="#f6ead6" /><rect x="10" y="46" width="20" height="14" fill="#b9645a" /></svg>
        <svg className="cat" viewBox="0 0 80 80" aria-hidden="true"><path d="M20 78c0-24 6-34 14-36L20 14l14 10h12l14-10-6 28c8 6 10 18 10 36Z" fill="#241f30" /><path className="tail" d="M66 78c14-2 12-22 4-24" stroke="#241f30" strokeWidth="7" fill="none" strokeLinecap="round" /><g className="blink" fill="#f2cf4f"><circle cx="33" cy="34" r="3.5" /><circle cx="49" cy="34" r="3.5" /></g></svg>
      </div>
      {open && (
        <OpenBook
          key={open.id}
          from={from.current}
          art={books.indexOf(open) + (open === active ? 0 : 2)}
          book={open}
          perDay={perDay}
          onClose={() => setOpenId(null)}
          onRemove={() => { store.remove('books', open.id); setOpenId(null) }}
          onChange={(b) => { if (b.page !== open.page) onRead(b.page - open.page); store.put('books', b) }}
        />
      )}
      {adding && (
        <FormModal title="New book" onClose={() => setAdding(false)}
          fields={[{ name: 'title', label: 'Title' }, { name: 'author', label: 'Author', required: false }, { name: 'pages', label: 'Total pages', type: 'number', value: '300' }]}
          onSave={(v) => v.title && store.put('books', { id: crypto.randomUUID(), title: v.title, author: v.author, page: 0, pages: Math.max(1, Math.round(Number(v.pages)) || 300), color: COLORS[books.length % COLORS.length], updatedAt: 0 })} />
      )}
    </section>
  )
}

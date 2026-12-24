import { BookOpen, Minus, Play, Plus, Quote, Search, Star, X, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { finishedIn, pace, shareRead, Status, statusOf, withPage } from '../lib/books'
import { addDays } from '../lib/dates'
import { Book, live } from '../lib/state'
import { Store } from '../lib/store'
import { Art, COLORS, ink, OpenBook } from './cards/Books'
import Modal from './Modal'
import { toast } from './Toasts'
import { ask } from './Confirm'

const FILTERS: [Status | 'all', string][] = [['all', 'All'], ['reading', 'Reading'], ['want', 'Want to read'], ['finished', 'Finished']]

const Cover = ({ book, art }: { book: Book; art: number }) => (
  <span className="lib-cover" style={{ background: book.color, color: ink(book.color) }}>
    <b>{book.title}</b><small>{book.author}</small><Art i={art} />
  </span>
)

function AddBook({ count, onSave, onClose }: { count: number; onSave: (b: Book) => void; onClose: () => void }) {
  const [shelf, setShelf] = useState<Status>('reading')
  const [color, setColor] = useState(COLORS[count % COLORS.length])
  return (
    <Modal title="New book" onClose={onClose}>
      <form onSubmit={(e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        const title = String(data.get('title')).trim()
        if (!title) return
        const pages = Math.max(1, Math.round(Number(data.get('pages'))) || 300)
        const book: Book = { id: crypto.randomUUID(), title, author: String(data.get('author')).trim(), page: 0, pages, color, want: shelf === 'want' || undefined, updatedAt: 0 }
        onSave(shelf === 'finished' ? { ...book, page: pages } : book)
        onClose()
      }}>
        <div className="tabs" role="group" aria-label="Shelf">
          {FILTERS.slice(1).map(([id, label]) => <button type="button" key={id} aria-pressed={shelf === id} onClick={() => setShelf(id as Status)}>{label}</button>)}
        </div>
        <label>Title<input name="title" required autoFocus maxLength={80} /></label>
        <label>Author<input name="author" maxLength={60} /></label>
        <label>Total pages<input name="pages" type="number" min={1} defaultValue={300} /></label>
        <div className="choices">
          {COLORS.map((c) => <button type="button" key={c} className="swatch" style={{ background: c }} aria-label={`Cover colour ${c}`} aria-pressed={color === c} onClick={() => setColor(c)} />)}
        </div>
        <footer><span /><button type="button" onClick={onClose}>Cancel</button><button className="primary">Add</button></footer>
      </form>
    </Modal>
  )
}

export default function Library({ store, today, perDay, pagesOn, onRead }: { store: Store; today: string; perDay: number; pagesOn: (day: string) => number; onRead: (pages: number) => void }) {
  const [filter, setFilter] = useState<Status | 'all'>('all')
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const from = useRef<DOMRect>(undefined)
  const openBook = (id: string) => (e: React.MouseEvent<HTMLElement>) => { from.current = e.currentTarget.getBoundingClientRect(); setOpenId(id) }

  const books = live(store.state.books)
  const reading = books.filter((b) => statusOf(b) === 'reading').sort((a, b) => b.updatedAt - a.updatedAt)
  const year = today.slice(0, 4)
  const done = finishedIn(books, year).length
  const goal = store.state.readingGoal
  const ahead = pace(done, goal, today)
  const wanted = query.trim().toLowerCase()
  const shown = books.filter((b) => (filter === 'all' || statusOf(b) === filter) && `${b.title} ${b.author}`.toLowerCase().includes(wanted))
  const kept = books.filter((b) => b.note?.trim())
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  const counts = week.map((d) => Math.max(0, pagesOn(d)))
  const most = Math.max(perDay, ...counts)
  const open = books.find((b) => b.id === openId)

  const save = (b: Book) => {
    const before = books.find((x) => x.id === b.id)
    if (before && b.page !== before.page) {
      onRead(b.page - before.page)
      if (statusOf(b) === 'finished' && statusOf(before) !== 'finished') toast('Book finished', b.title)
    }
    store.put('books', b)
  }
  const setGoal = (n: number) => store.patch(() => ({ readingGoal: Math.min(200, Math.max(1, n)) }))

  return (
    <div className="lib-page">
      <header>
        <div>
          <small>Library</small>
          <h1>Your reading room</h1>
          <p>{reading.length} on the go, {done} finished in {year}</p>
        </div>
        <button className="primary add-event" onClick={() => setAdding(true)}><Plus size={16} /> Book</button>
      </header>

      <div className="lib-top">
        <section className="card lib-now">
          <h2>Reading now</h2>
          {reading.length ? (
            <div>
              {reading.map((b) => (
                <article key={b.id}>
                  <button className="lib-tilt" onClick={openBook(b.id)} aria-label={`Open ${b.title}`}><Cover book={b} art={books.indexOf(b)} /></button>
                  <div>
                    <h3>{b.title}</h3>
                    <small>{b.author}</small>
                    <div className="bar"><b style={{ width: `${shareRead(b) * 100}%` }} /></div>
                    <p>Page {b.page} of {b.pages}</p>
                    <div className="lib-steps">{[5, 10, 25].map((n) => <button key={n} onClick={() => save(withPage(b, b.page + n, today))} aria-label={`Add ${n} pages to ${b.title}`}>+{n}</button>)}</div>
                  </div>
                </article>
              ))}
            </div>
          ) : <p className="lib-empty">Nothing open right now. Start one from your wish list.</p>}
        </section>

        <section className="card lib-goal">
          <h2>{year} goal</h2>
          <div className="lib-ring">
            <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43" /><circle className="arc" cx="50" cy="50" r="43" pathLength="100" strokeDasharray={`${goal ? Math.min(100, (done / goal) * 100) : 0} 100`} opacity={done ? 1 : 0} /></svg>
            <b>{done}</b><small>{goal ? `of ${goal} books` : 'books'}</small>
          </div>
          <div className="lib-set">
            <button disabled={goal < 2} onClick={() => setGoal(goal - 1)} aria-label="Lower the goal"><Minus size={15} /></button>
            <span>{!goal ? 'Set a goal with +' : done >= goal ? 'Goal reached' : ahead > 0 ? `${ahead} ahead of pace` : ahead < 0 ? `${-ahead} behind pace` : 'Right on pace'}</span>
            <button onClick={() => setGoal(goal + 1)} aria-label="Raise the goal"><Plus size={15} /></button>
          </div>
        </section>

        <section className="card lib-week">
          <h2>Pages this week</h2>
          <p>{counts.reduce((a, b) => a + b, 0)} pages, aiming for {perDay} a day</p>
          <div>
            {week.map((d, i) => (
              <span key={d} title={`${counts[i]} pages`}>
                <em>{counts[i] || ''}</em>
                <i><b className={counts[i] >= perDay ? 'met' : ''} style={{ height: `${(counts[i] / most) * 100}%` }} /></i>
                {new Date(`${d}T12:00`).toLocaleDateString('en-GB', { weekday: 'narrow' })}
              </span>
            ))}
          </div>
        </section>
      </div>

      <section className="card lib-shelves">
        <div className="lib-bar">
          <div className="tabs" role="group" aria-label="Shelf">
            {FILTERS.map(([id, label]) => <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label} <small>{id === 'all' ? books.length : books.filter((b) => statusOf(b) === id).length}</small></button>)}
          </div>
          <div className="lib-search"><Search size={15} /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title or author" aria-label="Search books" /></div>
        </div>
        <div className="lib-grid" key={filter}>
          {shown.map((b) => (
            <figure key={b.id}>
              <button className="lib-tilt" onClick={openBook(b.id)} aria-label={`Open ${b.title}`}><Cover book={b} art={books.indexOf(b)} /></button>
              <button className="lib-remove" aria-label={`Delete ${b.title}`} title="Delete book" onClick={async () => { if (await ask(`Delete “${b.title}”?`, 'It leaves your library for good.')) { store.remove('books', b.id); toast('Book deleted', b.title) } }}><Trash2 size={13} /></button>
              <figcaption>
                {statusOf(b) === 'finished' ? (
                  <span className="lib-stars" role="group" aria-label={`Rating for ${b.title}`}>
                    {[1, 2, 3, 4, 5].map((n) => <button key={n} aria-label={`${n} stars`} aria-pressed={(b.rating ?? 0) >= n} onClick={() => store.put('books', { ...b, rating: b.rating === n ? undefined : n })}><Star size={14} /></button>)}
                  </span>
                ) : statusOf(b) === 'want' ? (
                  <button className="lib-start" onClick={() => store.put('books', { ...b, want: undefined })}><Play size={11} fill="currentColor" /> Start reading</button>
                ) : (
                  <><span className="bar"><b style={{ width: `${shareRead(b) * 100}%` }} /></span><small>{Math.round(shareRead(b) * 100)}%</small></>
                )}
              </figcaption>
            </figure>
          ))}
          <button className="lib-add" onClick={() => setAdding(true)}><Plus size={20} />Add a book</button>
        </div>
        {!shown.length && <p className="lib-empty">{wanted ? <>Nothing matches “{query.trim()}”. <button onClick={() => setQuery('')}><X size={12} /> Clear</button></> : 'This shelf is waiting for its first book.'}</p>}
      </section>

      <section className="card lib-kept">
        <h2>What stayed with you</h2>
        {kept.length ? (
          <div>{kept.map((b) => <button key={b.id} onClick={openBook(b.id)} style={{ '--c': b.color } as React.CSSProperties}><Quote size={15} /><q>{b.note}</q><small>{b.title}</small></button>)}</div>
        ) : <p className="lib-empty"><BookOpen size={18} /> Open a book and write a line you want to keep. It will show up here.</p>}
      </section>

      {open && <OpenBook key={open.id} from={from.current} art={books.indexOf(open)} book={open} perDay={perDay} onClose={() => setOpenId(null)} onRemove={() => { store.remove('books', open.id); setOpenId(null) }} onChange={save} />}
      {adding && <AddBook count={books.length} onClose={() => setAdding(false)} onSave={(b) => store.put('books', b.page >= b.pages ? { ...b, finishedOn: today } : b)} />}
    </div>
  )
}

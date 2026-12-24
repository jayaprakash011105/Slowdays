import { ChevronLeft, ChevronRight, ListChecks, Pencil, Pin, Plus, Trash2 } from 'lucide-react'
import { CSSProperties, FormEvent, useEffect, useRef, useState } from 'react'
import { pagesIn } from '../lib/notes'
import { live, Note, Notebook } from '../lib/state'
import { Store } from '../lib/store'
import { BookOpening } from './BookOpening'
import { Art, COLORS, ink } from './cards/Books'
import Modal from './Modal'
import Page, { PageHandle } from './Page'
import { toast } from './Toasts'
import { usePageTurns } from './usePageTurns'
import { ask } from './Confirm'

const count = (n: number) => `${n} ${n === 1 ? 'note' : 'notes'}`
const dayLabel = (day: string) => new Date(`${day}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })

/** A delete button that asks once more before it does anything. */
function Sure({ label, ask, onSure, children }: { label: string; ask: string; onSure: () => void; children: React.ReactNode }) {
  const [sure, setSure] = useState(false)
  return sure
    ? <button type="button" className="nb-sure" autoFocus onBlur={() => setSure(false)} onClick={onSure}>{ask}</button>
    : <button type="button" aria-label={label} title={label} onClick={() => setSure(true)}>{children}</button>
}

function BookForm({ book, count: notes, onSave, onDelete, onClose }: { book: Partial<Notebook>; count: number; onSave: (name: string, color: string, art: number) => void; onDelete: () => void; onClose: () => void }) {
  const [name, setName] = useState(book.name ?? '')
  const [color, setColor] = useState(book.color ?? COLORS[0])
  const [art, setArt] = useState(book.art ?? 0)
  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onSave(name.trim(), color, art)
    onClose()
  }
  return (
    <Modal title={book.id ? 'Edit notebook' : 'New notebook'} onClose={onClose}>
      <form onSubmit={save}>
        <label>Name<input autoFocus required maxLength={24} placeholder="Travel" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <div className="nb-colors" role="group" aria-label="Cover colour">
          {COLORS.map((c, i) => <button type="button" key={c} style={{ background: c }} aria-label={`Colour ${i + 1}`} aria-pressed={color === c} onClick={() => setColor(c)} />)}
        </div>
        <div className="nb-arts" role="group" aria-label="Cover drawing">
          {[0, 1, 2, 3, 4].map((i) => <button type="button" key={i} style={{ background: color }} aria-label={`Drawing ${i + 1}`} aria-pressed={art === i} onClick={() => setArt(i)}><Art i={i} /></button>)}
        </div>
        <footer>
          {book.id ? <Sure label="Delete notebook" ask={notes ? `Delete it and ${count(notes)}?` : 'Delete it?'} onSure={() => { onDelete(); onClose() }}><Trash2 size={15} /></Sure> : <span />}
          <button type="button" onClick={onClose}>Cancel</button>
          <button className="primary">Save</button>
        </footer>
      </form>
    </Modal>
  )
}

export default function Notes({ store, today }: { store: Store; today: string }) {
  const books = live(store.state.notebooks)
  const [bookId, setBookId] = useState<string | undefined>(books[0]?.id)
  const [noteId, setNoteId] = useState<string>()
  const [form, setForm] = useState<Partial<Notebook> | null>(null)
  const [opening, setOpening] = useState<{ book: Notebook; from: DOMRect; to: DOMRect } | null>(null)
  const desk = useRef<HTMLDivElement>(null)
  const shelf = useRef<HTMLDivElement>(null)
  const page = useRef<PageHandle>(null)
  const { canvas, turn } = usePageTurns()

  const book = books.find((b) => b.id === bookId) ?? books[0]
  const pages = book ? pagesIn(store.state.notes, book.id) : []
  const at = Math.max(0, pages.findIndex((n) => n.id === noteId))
  const note: Note | undefined = pages[at]

  /** Brings the book forward from its place on the shelf and swings it open. */
  const open = (next: Notebook) => {
    setBookId(next.id)
    setNoteId(undefined)
    const cover = shelf.current?.querySelector(`[data-book="${next.id}"]`)
    if (!cover || !desk.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // On a phone the open book is the writing page alone; the contents sit below it.
    const lies = matchMedia('(max-width: 700px)').matches ? desk.current.children[1] : desk.current
    lies.scrollIntoView({ block: 'nearest' })
    setOpening({ book: next, from: cover.getBoundingClientRect(), to: lies.getBoundingClientRect() })
  }

  useEffect(() => {
    const soon = setTimeout(() => book && open(book), 300)
    return () => clearTimeout(soon)
  }, [])

  const dropBook = (id: string) => {
    pagesIn(store.state.notes, id).forEach((n) => store.remove('notes', n.id))
    store.remove('notebooks', id)
    setBookId(undefined)
  }
  const askDrop = async (b: Notebook) => {
    const notes = pagesIn(store.state.notes, b.id).length
    if (!(await ask(`Delete “${b.name}”?`, notes ? `The notebook and its ${count(notes)} will be gone for good.` : 'This empty notebook will be gone for good.'))) return
    dropBook(b.id)
    toast('Notebook deleted', b.name)
  }

  const goTo = (id: string, index: number) => {
    if (id === note?.id) return
    turn(index < at, 1)
    setNoteId(id)
  }
  const step = (by: number) => {
    const index = (at + by + pages.length) % pages.length
    turn(by < 0, 1)
    setNoteId(pages[index].id)
  }
  const write = (change: Partial<Note>) => note && store.put('notes', { ...note, ...change })
  const addNote = () => {
    if (!book) return
    const id = crypto.randomUUID()
    store.put('notes', { id, book: book.id, title: '', body: '', day: today, updatedAt: 0 })
    if (pages.length) turn(false, 1)
    setNoteId(id)
  }

  return (
    <div className="nb-page">
      <header>
        <div>
          <small>Notes</small>
          <h1>Your notebooks</h1>
          <p>{books.length ? `${books.length} ${books.length === 1 ? 'book' : 'books'} on the shelf` : 'Start a notebook.'}</p>
        </div>
        <button className="primary add-event" onClick={() => setForm({})}><Plus size={16} /> New notebook</button>
      </header>

      <div className="nb-room">
        <div className="nb-case" ref={shelf}>
          {books.map((b) => (
            <span key={b.id} className="nb-slot">
            <button data-book={b.id} className="nb-cover" style={{ background: b.color, color: ink(b.color) }} aria-pressed={b.id === book?.id}
              onClick={() => open(b)} aria-label={`Open ${b.name}`}>
              <b>{b.name}</b><small>{count(pagesIn(store.state.notes, b.id).length)}</small><Art i={b.art} />
            </button>
            <button className="nb-del" aria-label={`Delete ${b.name}`} title="Delete notebook" onClick={() => askDrop(b)}><Trash2 size={12} /></button>
            </span>
          ))}
          <button className="nb-new" onClick={() => setForm({})}><Plus size={16} /> Add a book</button>
        </div>

        {book && (
          <div className="nb-desk" ref={desk} style={{ '--bind': book.color, visibility: opening ? 'hidden' : undefined } as CSSProperties}>
            <div className="nb-leaf" key={opening ? 'closed' : book.id}>
              <div className="nb-stamp">{book.name}<small>{count(pages.length)}</small></div>
              <div className="nb-head">
                <h3>Contents</h3>
                <button aria-label="Edit notebook" title="Edit notebook" onClick={() => setForm(book)}><Pencil size={14} /></button>
              </div>
              <ol className="nb-contents">
                {pages.map((n, i) => (
                  <li key={n.id}>
                    <button aria-current={n.id === note?.id ? 'page' : undefined} onClick={() => goTo(n.id, i)}>
                      {n.pinned && <Pin size={11} />}<span>{n.title || 'Untitled'}</span><i /><em>{i + 1}</em>
                    </button>
                  </li>
                ))}
              </ol>
              <button className="nb-add" onClick={addNote}><Plus size={13} /> New note</button>
            </div>

            <div className="nb-leaf" key={opening ? 'blank' : `${book.id} page`}>
              {note ? (
                <>
                  <div className="nb-head">
                    <small>{dayLabel(note.day)}</small>
                    <span>
                      <button aria-label="Checkbox" title="Put a checkbox on this line" onMouseDown={(e) => e.preventDefault()} onClick={() => page.current?.box()}><ListChecks size={15} /></button>
                      <button aria-label={note.pinned ? 'Unpin' : 'Pin to the top'} title={note.pinned ? 'Unpin' : 'Pin to the top'} aria-pressed={!!note.pinned} onClick={() => write({ pinned: !note.pinned })}><Pin size={15} /></button>
                      <Sure key={note.id} label="Delete note" ask="Delete?" onSure={() => { store.remove('notes', note.id); setNoteId(pages[at + 1]?.id ?? pages[at - 1]?.id); toast('Note deleted', note.title || 'Untitled') }}><Trash2 size={15} /></Sure>
                    </span>
                  </div>
                  <input className="nb-title" aria-label="Title" maxLength={60} placeholder="Untitled" value={note.title} onChange={(e) => write({ title: e.target.value })} />
                  <Page key={note.id} ref={page} body={note.body} onChange={(body) => write({ body })} />
                  <div className="nb-foot">
                    <button aria-label="Previous page" disabled={pages.length < 2} onClick={() => step(-1)}><ChevronLeft size={15} /></button>
                    <small>page {at + 1} of {pages.length}</small>
                    <button aria-label="Next page" disabled={pages.length < 2} onClick={() => step(1)}><ChevronRight size={15} /></button>
                  </div>
                </>
              ) : (
                <div className="nb-blank">
                  <p>This notebook is waiting for its first page.</p>
                  <button className="nb-add" onClick={addNote}><Plus size={13} /> New note</button>
                </div>
              )}
            </div>
            <canvas className="nb-turns" ref={canvas} aria-hidden="true" />
          </div>
        )}
      </div>

      {opening && (
        <BookOpening book={{ title: opening.book.name, author: count(pagesIn(store.state.notes, opening.book.id).length), color: opening.book.color }}
          from={opening.from} to={opening.to} ink={ink(opening.book.color)} art={<Art i={opening.book.art} />} onDone={() => setOpening(null)} />
      )}
      {form && (
        <BookForm book={form} count={form.id ? pagesIn(store.state.notes, form.id).length : 0} onClose={() => setForm(null)}
          onSave={(name, color, art) => {
            const id = form.id ?? crypto.randomUUID()
            store.put('notebooks', { ...form, id, name, color, art, updatedAt: 0 })
            if (!form.id) { setBookId(id); setNoteId(undefined) }
          }}
          onDelete={() => dropBook(form.id!)} />
      )}
    </div>
  )
}

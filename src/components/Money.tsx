import { Check, ChevronDown, ChevronLeft, ChevronUp, Download, ChevronRight, Leaf, Pencil, Plus, Trash2 } from 'lucide-react'
import { CSSProperties, FormEvent, ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { addDays, weekStart } from '../lib/dates'
import { counted, progressOf } from '../lib/goals'
import { Receipt, saveReceipt } from '../lib/receipt'
import { categoriesWith, Category, categoryOf, daysBetween, dueDate, monthOf, perDayLeft, rupees, shiftMonth, SUGGESTIONS, trend, usuals } from '../lib/money'
import { Picker } from './Goals'
import { Bill, Goal, live, Money as Entry } from '../lib/state'
import { Store } from '../lib/store'
import CategoryForm from './CategoryForm'
import { DatePick } from './DateCard'
import Modal, { FormModal } from './Modal'
import ReceiptKeep from './ReceiptKeep'
import { toast } from './Toasts'

const newEntry = (day: string): Entry => ({ id: crypto.randomUUID(), updatedAt: 0, title: '', amount: 0, day })

const Chips = ({ categories, value, onPick }: { categories: Category[]; value?: string; onPick: (id: string) => void }) => (
  <div className="mon-chips" role="group" aria-label="Category">
    {categories.filter((c) => c.id !== 'unsorted').map((c) => <button type="button" key={c.id} style={{ '--c': c.color } as CSSProperties} aria-pressed={value === c.id} onClick={() => onPick(c.id)}><span aria-hidden="true">{c.icon}</span> {c.label}</button>)}
  </div>
)

/** Shows the first few rows; the rest scroll under them. */
function Scroller({ count, show = 4, children }: { count: number; show?: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [below, setBelow] = useState(0)

  const look = () => {
    const el = box.current!
    const edge = el.scrollTop + el.clientHeight + 4
    setBelow([...el.querySelectorAll('article')].filter((a) => a.offsetTop + a.offsetHeight > edge).length)
  }
  useLayoutEffect(() => {
    const el = box.current!
    const fit = () => {
      const last = count > show ? el.querySelectorAll('article')[show - 1] : undefined
      el.style.maxHeight = last ? `${last.offsetTop + last.offsetHeight}px` : ''
      look()
    }
    el.scrollTop = 0
    fit()
    // Rows can wrap, and the card can be squeezed, so measure again when the size changes.
    const watch = new ResizeObserver(fit)
    watch.observe(el.parentElement!)
    return () => watch.disconnect()
  }, [count, show])

  return (
    <>
      <div className="mon-scroll" ref={box} onScroll={look}>{children}</div>
      {(count > show || below > 0) && (
        <button className="mon-more" onClick={() => box.current!.scrollTo({ top: below ? box.current!.scrollTop + box.current!.clientHeight - 24 : 0, behavior: 'smooth' })}>
          {below ? <><ChevronDown size={14} /> {below} more</> : <><ChevronUp size={14} /> Back to top</>}
        </button>
      )}
    </>
  )
}

function EntryForm({ entry, categories, onSave, onClose }: { entry: Entry; categories: Category[]; onSave: (e: Entry) => void; onClose: () => void }) {
  const [draft, setDraft] = useState(entry)
  const set = (extra: Partial<Entry>) => setDraft((d) => ({ ...d, ...extra }))
  return (
    <Modal title={entry.title ? 'Edit entry' : 'New entry'} onClose={onClose}>
      <form onSubmit={(e) => {
        e.preventDefault()
        if (!(draft.amount > 0)) return
        const title = draft.title.trim() || (draft.income ? 'Income' : 'Spending')
        onSave({ ...draft, title, category: draft.income ? undefined : draft.category ?? categoryOf({ title }, categories).id })
        onClose()
      }}>
        <div className="tabs" role="group" aria-label="Kind">
          <button type="button" aria-pressed={!draft.income} onClick={() => set({ income: undefined })}>Spent</button>
          <button type="button" aria-pressed={!!draft.income} onClick={() => set({ income: true })}>Received</button>
        </div>
        <label>Amount (₹)<input type="number" min="0.01" step="0.01" required autoFocus value={draft.amount || ''} onChange={(e) => set({ amount: Number(e.target.value) })} /></label>
        <label>For what?<input value={draft.title} maxLength={60} onChange={(e) => set({ title: e.target.value })} placeholder={draft.income ? 'Salary' : 'Groceries'} /></label>
        {!draft.income && (
          <Picker label="Category" value={draft.category ?? categoryOf(draft, categories).id} onPick={(category) => set({ category })}
            choices={[...categories.filter((c) => c.id !== 'unsorted'), ...SUGGESTIONS.filter((s) => !categories.some((c) => c.id === s.id))]
              .map((c) => ({ value: c.id, label: c.label, color: c.color, Icon: () => <b aria-hidden="true">{c.icon}</b> }))} />
        )}
        <div className="date-label">Date<DatePick label="Date" value={draft.day} onChange={(day) => set({ day })} /></div>
        <footer><span /><button type="button" onClick={onClose}>Cancel</button><button className="primary">Save</button></footer>
      </form>
    </Modal>
  )
}

export default function Money({ store, today }: { store: Store; today: string }) {
  const [month, setMonth] = useState(today.slice(0, 7))
  const [editing, setEditing] = useState<Entry | null>(null)
  const [budgeting, setBudgeting] = useState(false)
  const [quick, setQuick] = useState({ amount: '', title: '', category: '' })
  const [picked, setPicked] = useState<string | null>(null)
  const [only, setOnly] = useState<string | null>(null)
  const [bill, setBill] = useState<Partial<Bill> | null>(null)
  const [saving, setSaving] = useState<Partial<Goal> | null>(null)
  const [dropping, setDropping] = useState<string | null>(null)
  const [range, setRange] = useState<'today' | 'week' | 'month'>('month')
  const [keeping, setKeeping] = useState<{ receipt: Receipt; from: DOMRect } | null>(null)
  const [printed, setPrinted] = useState(0)
  const paper = useRef<HTMLDivElement>(null)

  /** The category being edited, or '' while adding one. */
  const [kind, setKind] = useState<string | null>(null)

  const all = live(store.state.money)
  const categories = categoriesWith(store.state.spending)
  const kept = categories.filter((c) => c.id !== 'unsorted')
  const { list, days, spent, earned, byCategory } = monthOf(all, month, categories)
  const budget = store.state.budget
  const left = budget - spent
  const current = month === today.slice(0, 7)
  const fill = budget ? Math.max(0, Math.min(1, left / budget)) : 0
  const most = Math.max(1, ...days)
  const name = new Date(`${month}-01T12:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  const first = all.reduce((a, m) => (m.day < a ? m.day : a), today)
  const date = (i: number) => `${month}-${String(i + 1).padStart(2, '0')}`
  const tracked = (i: number) => all.length > 0 && date(i) >= first && date(i) <= today
  const free = days.filter((v, i) => !v && tracked(i)).length
  const monday = weekStart(today)
  const inRange = range === 'today' ? all.filter((m) => m.day === today) : range === 'week' ? all.filter((m) => m.day >= monday && m.day <= addDays(monday, 6)) : list
  const shown = inRange.filter((m) => (!picked || m.day === picked) && (!only || (!m.income && categoryOf(m, categories).id === only)))
  const byDay = [...new Set(shown.map((m) => m.day))].sort().reverse()
  const goals = live(store.state.goals).filter((g) => g.unit === '₹')
  let turned = 0
  const paidBy = (b: Bill) => list.find((m) => m.billId === b.id)
  const bills = live(store.state.bills).sort((a, b) => Number(!!paidBy(a)) - Number(!!paidBy(b)) || a.dueDay - b.dueDay)
  const late = bills.filter((b) => !paidBy(b) && dueDate(b.dueDay, month) < today).length
  const owing = bills.filter((b) => !paidBy(b)).reduce((a, b) => a + b.amount, 0)
  const months = trend(all, month)
  const peak = Math.max(budget, ...months.map((m) => m.spent), 1)
  const limits = store.state.limits
  const spentOn = (id: string) => byCategory.find((c) => c.id === id)?.total ?? 0
  const over = kept.filter((c) => limits[c.id] && spentOn(c.id) > limits[c.id]).length

  const move = (by: number) => { setMonth(shiftMonth(month, by)); setRange('month'); setPicked(null); setOnly(null) }
  const log = (title: string, amount: number, category?: string, extra?: Partial<Entry>) => {
    const day = picked ?? (current ? today : `${month}-01`)
    store.put('money', { ...newEntry(day), title, amount, category: category || categoryOf({ title }, categories).id, ...extra })
    toast('Noted', `${rupees(amount)} · ${title}`)
  }
  const addQuick = (e: FormEvent) => {
    e.preventDefault()
    const amount = Number(quick.amount)
    if (!(amount > 0)) return
    log(quick.title.trim() || 'Spending', amount, quick.category)
    setQuick({ amount: '', title: '', category: '' })
  }
  const show = (next: 'today' | 'week' | 'month') => {
    if (next !== 'month') setMonth(today.slice(0, 7))
    setRange(next)
    setPicked(null)
    setOnly(null)
  }
  const spentShown = shown.reduce((a, m) => a + (m.income ? 0 : m.amount), 0)
  const short = (day: string) => new Date(`${day}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  const saidSaved = (file: string) => toast('Saved to Downloads', file)
  const download = () => {
    const receipt: Receipt = {
      period: picked ? short(picked) : range === 'today' ? short(today) : range === 'week' ? `Week of ${short(monday)}` : name,
      lines: [...shown].sort((a, b) => b.day.localeCompare(a.day)).map((m) => ({ icon: m.income ? '💰' : categoryOf(m, categories).icon, title: m.title, amount: `${m.income ? '+' : ''}${rupees(m.amount)}`, when: short(m.day) })),
      total: rupees(spentShown),
      file: `slowdays-receipt-${today}-${new Date().toTimeString().slice(0, 8).replace(/:/g, '')}.png`,
    }
    saveReceipt(receipt)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) saidSaved(receipt.file)
    else setKeeping({ receipt, from: paper.current!.getBoundingClientRect() })
  }
  const deleteCategory = (id: string, label: string) => {
    store.patch((s) => {
      const next = { ...s.limits }
      delete next[id]
      return { limits: next, spending: s.spending.filter((c) => c.id !== id) }
    })
    setDropping(null)
    if (only === id) setOnly(null)
    toast('Category deleted', label)
  }
  const due = (b: Bill) => {
    const date = dueDate(b.dueDay, month)
    const away = daysBetween(today, date)
    if (!current) return { text: `Due ${new Date(`${date}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`, late: date < today }
    return { text: away === 0 ? 'Due today' : away > 0 ? `Due in ${away} ${away === 1 ? 'day' : 'days'}` : `${-away} ${away === -1 ? 'day' : 'days'} late`, late: away < 0 }
  }

  return (
    <div className="mon-page">
      <header>
        <div>
          <small>Money</small>
          <h1>Calm money</h1>
          <p>{rupees(spent)} spent, {rupees(earned)} received in {name}</p>
        </div>
        <div className="mon-month">
          <button onClick={() => move(-1)} aria-label="Previous month"><ChevronLeft size={16} /></button>
          <b>{name}</b>
          <button onClick={() => move(1)} aria-label="Next month"><ChevronRight size={16} /></button>
        </div>
        <button className="primary add-event" onClick={() => setEditing(newEntry(today))}><Plus size={16} /> Entry</button>
      </header>

      <div className="mon-bottom">
        <section className="card mon-list">
          <div className="mon-head">
            <h2>{picked ? new Date(`${picked}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : 'Entries'}</h2>
            {(picked || only) && <button className="mon-clear" onClick={() => { setPicked(null); setOnly(null) }}>Show all</button>}
            <div className="tabs" role="group" aria-label="Show entries from">
              {([['today', 'Today'], ['week', 'This week'], ['month', 'This month']] as const).map(([id, label]) => <button key={id} aria-pressed={!picked && range === id} onClick={() => show(id)}>{label}</button>)}
            </div>
          </div>
          {usuals(all).length > 0 && (
            <div className="mon-usual">
              <small>One tap</small>
              {usuals(all).map((u) => <button key={u.title + u.amount} onClick={() => log(u.title, u.amount)}>{categoryOf(u, categories).icon} {u.title} <b>{rupees(u.amount)}</b></button>)}
            </div>
          )}
          <form className="mon-quick" onSubmit={addQuick}>
            <input type="number" min="0.01" step="0.01" placeholder="₹ Amount" aria-label="Amount" value={quick.amount} onChange={(e) => setQuick({ ...quick, amount: e.target.value })} />
            <input placeholder="What was it? e.g. groceries" aria-label="What was it" maxLength={60} value={quick.title} onChange={(e) => setQuick({ ...quick, title: e.target.value })} />
            <button className="primary">Add</button>
            <Chips categories={categories} value={quick.category || (quick.title ? categoryOf({ title: quick.title }, categories).id : undefined)} onPick={(category) => setQuick({ ...quick, category })} />
          </form>
          <div className="mon-printer">
            <span className="mon-slot" aria-hidden="true" />
            <div className="mon-feed">
              <div className="mon-paper" ref={paper} key={`${month} ${picked} ${only} ${range} ${printed}`} style={{ visibility: keeping ? 'hidden' : undefined }}>
                <Scroller count={shown.length}>
                {byDay.map((day) => (
                  <div key={day}>
                    <h3>{day === today ? 'Today' : new Date(`${day}T12:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</h3>
                    {shown.filter((m) => m.day === day).reverse().map((m) => {
                      const c = categoryOf(m, categories)
                      return (
                        <article key={m.id} style={{ '--c': m.income ? '#5f9a6a' : c.color } as CSSProperties}>
                          <button onClick={() => setEditing(m)} title={m.income ? 'Received' : c.label}>
                            <i aria-hidden="true">{m.income ? '💰' : c.icon}</i>
                            <span>{m.title}</span>
                            <b className={m.income ? 'in' : ''}>{m.income ? '+' : ''}{rupees(m.amount)}</b>
                          </button>
                          <button className="mon-trash" onClick={() => store.remove('money', m.id)} aria-label={`Delete ${m.title}`}><Trash2 size={14} /></button>
                        </article>
                      )
                    })}
                  </div>
                ))}
                </Scroller>
                {shown.length
                  ? <p className="mon-total">Total spent<b>{rupees(spentShown)}</b></p>
                  : <p className="mon-empty">No entries here yet.</p>}
              </div>
            </div>
            {shown.length > 0 && <button className="mon-download" onClick={download}><Download size={14} /> Download receipt</button>}
          </div>
        </section>

        <div className="mon-side">
          <div>
          <section className="card mon-save">
            <h2>Saving for</h2>
            <button className="mon-edit" onClick={() => setSaving({})} aria-label="Add something to save for"><Plus size={15} /></button>
            <Scroller count={goals.length} show={2}>
              {goals.map((g) => {
                const p = progressOf(g, store.state)
                const add = (n: number) => {
                  store.put('goals', { ...g, current: g.current + n })
                  toast(p.current + n >= p.target ? 'Goal reached' : 'Saved', `${rupees(n)} · ${g.title}`)
                }
                return (
                  <article key={g.id}>
                    <header>
                      <span>{g.title}</span>
                      <button onClick={() => setSaving(g)} aria-label={`Edit ${g.title}`}><Pencil size={13} /></button>
                      {dropping === g.id
                        ? <button className="sure" onClick={() => { store.remove('goals', g.id); setDropping(null) }} onBlur={() => setDropping(null)} autoFocus>Delete?</button>
                        : <button onClick={() => setDropping(g.id)} aria-label={`Delete ${g.title}`}><Trash2 size={13} /></button>}
                    </header>
                    <div className="bar"><b style={{ width: `${p.share * 100}%` }} /></div>
                    <small>{rupees(p.current)} of {rupees(p.target)}{p.share >= 1 ? ' · reached' : ` · ${rupees(p.target - p.current)} to go`}</small>
                    <div>{[500, 1000, 5000].map((n) => <button key={n} onClick={() => add(n)}>+{rupees(n)}</button>)}</div>
                  </article>
                )
              })}
            </Scroller>
            {!goals.length && <p className="mon-empty">Add something to save for, like a trip or a new phone.</p>}
          </section>

          <section className="card mon-bills">
            <h2>Monthly bills</h2>
            <button className="mon-edit" onClick={() => setBill({})} aria-label="Add a bill"><Plus size={15} /></button>
            <Scroller count={bills.length}>
              {bills.map((b) => {
                const paid = paidBy(b)
                const when = due(b)
                return (
                  <article key={b.id} className={paid ? 'paid' : when.late ? 'late' : ''}>
                    <button className="mon-tick" aria-pressed={!!paid} aria-label={`${paid ? 'Unmark' : 'Pay'} ${b.title}`}
                      onClick={() => paid ? store.remove('money', paid.id) : log(b.title, b.amount, 'bills', { billId: b.id, day: current ? today : dueDate(b.dueDay, month) })}>{paid && <Check size={14} />}</button>
                    <button className="mon-bill" onClick={() => setBill(b)}><span>{b.title}<small>{paid ? 'Paid' : when.text}</small></span><b>{rupees(b.amount)}</b></button>
                    <button className="mon-trash" onClick={() => store.remove('bills', b.id)} aria-label={`Delete bill ${b.title}`}><Trash2 size={14} /></button>
                  </article>
                )
              })}
            </Scroller>
            <p className="mon-empty">{!bills.length ? 'Add rent, phone or subscriptions and tick them off each month.' : owing ? `${rupees(owing)} still to pay${late ? ` · ${late} late` : ''}` : 'All paid for this month.'}</p>
          </section>
          </div>
        </div>
      </div>

      <div className="mon-top">
        <section className="card mon-jar">
          <h2>Left to spend</h2>
          <button className="mon-edit" onClick={() => setBudgeting(true)} aria-label="Change monthly budget"><Pencil size={14} /></button>
          <svg viewBox="0 0 200 220" aria-hidden="true">
            <defs><clipPath id="jar"><path d="M58 40h84v14q26 12 26 46v76q0 28-28 28H60q-28 0-28-28v-76q0-34 26-46Z" /></clipPath></defs>
            <g clipPath="url(#jar)">
              <g className="mon-level" style={{ translate: `0px ${204 - fill * 150}px` }}>
                <path d="M0 0q25-9 50 0t50 0t50 0t50 0t50 0t50 0V200H0Z" />
                {[[62, 24], [96, 40], [132, 20], [80, 72], [122, 64], [58, 108], [142, 104], [102, 98]].map(([x, y], i) => <g key={i} className="mon-coin" style={{ animationDelay: `${i * -.7}s` }}><circle cx={x} cy={y} r="11" /><text x={x} y={y + 4}>₹</text></g>)}
              </g>
            </g>
            <path className="mon-glass" d="M58 40h84v14q26 12 26 46v76q0 28-28 28H60q-28 0-28-28v-76q0-34 26-46Z" />
            <rect className="mon-lid" x="50" y="22" width="100" height="18" rx="7" />
          </svg>
          <b className={budget && left < 0 ? 'mon-over' : ''}>{rupees(left)}</b>
          <p>{!budget ? 'Set a monthly budget with the pencil' : left < 0 ? `Over your ${rupees(budget)} budget` : current ? `of ${rupees(budget)} · ${rupees(perDayLeft(budget, spent, today))} a day` : `of ${rupees(budget)}`}</p>
        </section>

        <section className="card mon-where">
          <h2>Where it went</h2>
          {byCategory.length ? (
            <>
              <div className="mon-ring">
                <svg viewBox="0 0 100 100" aria-hidden="true">
                  {byCategory.map((c) => {
                    const share = (c.total / spent) * 100
                    const offset = -turned
                    turned += share
                    return <circle key={c.id} cx="50" cy="50" r="40" pathLength="100" stroke={c.color} strokeDasharray={`${Math.max(0, share - .6)} 100`} strokeDashoffset={offset} opacity={only && only !== c.id ? .25 : 1} />
                  })}
                </svg>
                <b>{rupees(only ? byCategory.find((c) => c.id === only)?.total ?? 0 : spent)}</b>
                <small>{only ? byCategory.find((c) => c.id === only)?.label : 'spent'}</small>
              </div>
              <ul>
                {byCategory.map((c) => (
                  <li key={c.id}><button aria-pressed={only === c.id} onClick={() => setOnly(only === c.id ? null : c.id)}><i style={{ background: c.color }} />{c.label}<span>{Math.round((c.total / spent) * 100)}%</span></button></li>
                ))}
              </ul>
            </>
          ) : <p className="mon-empty">Nothing spent yet. Your first entry draws the circle.</p>}
        </section>

        <section className="card mon-days">
          <h2>Day by day</h2>
          <p>{free} no-spend {free === 1 ? 'day' : 'days'}</p>
          <div>
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <em key={i}>{d}</em>)}
            {days.map((v, i) => (
              <button key={i} style={{ gridColumnStart: i ? undefined : ((new Date(`${date(0)}T12:00`).getDay() + 6) % 7) + 1, '--heat': v ? .2 + (v / most) * .8 : 0 } as CSSProperties}
                className={[v ? 'spent' : tracked(i) ? 'free' : '', date(i) === today ? 'today' : ''].join(' ')}
                aria-pressed={picked === date(i)} aria-label={`${i + 1}: ${v ? rupees(v) : 'no spending'}`} title={v ? rupees(v) : tracked(i) ? 'No-spend day' : ''}
                onClick={() => setPicked(picked === date(i) ? null : date(i))}>
                {!v && tracked(i) ? <Leaf size={12} /> : i + 1}
              </button>
            ))}
          </div>
        </section>
      </div>

      <div className="mon-foot">
        <section className="card mon-limits">
          <h2>Categories</h2>
          <button className="mon-edit" onClick={() => setKind('')} aria-label="Add category"><Plus size={15} /></button>
          <p>{over ? `${over} over the limit` : Object.keys(limits).length ? 'All inside their limits' : 'Edit a category to give it a monthly limit.'}</p>
          <div>
            {kept.map((c) => {
              const used = spentOn(c.id)
              const limit = limits[c.id]
              return (
                <article key={c.id} className={limit && used > limit ? 'over' : ''} style={{ '--c': c.color } as CSSProperties}>
                  <header>
                    <span>{c.icon} {c.label}</span>
                    <button onClick={() => setKind(c.id)} aria-label={`Edit ${c.label}`}><Pencil size={13} /></button>
                    {dropping === c.id
                      ? <button className="sure" onClick={() => deleteCategory(c.id, c.label)} onBlur={() => setDropping(null)} autoFocus>Delete?</button>
                      : <button onClick={() => setDropping(c.id)} aria-label={`Delete ${c.label}`}><Trash2 size={13} /></button>}
                  </header>
                  <i><b style={{ width: `${limit ? Math.min(1, used / limit) * 100 : 0}%` }} /></i>
                  <footer>
                    <small>{limit ? `${rupees(used)} of ${rupees(limit)}` : used ? rupees(used) : 'Nothing yet'}</small>
                  </footer>
                </article>
              )
            })}
          </div>
          {!kept.length && <p className="mon-empty">No categories yet. Press + to add one.</p>}
        </section>

        <section className="card mon-trend">
          <h2>Six months</h2>
          <p>{budget ? `The dashed line is your ${rupees(budget)} budget. ` : ''}Tap a month to open it.</p>
          <div>
            {budget > 0 && <i style={{ bottom: `calc(22px + (100% - 40px) * ${budget / peak})` }} />}
            {months.map((m) => (
              <button key={m.month} aria-pressed={m.month === month} onClick={() => move((Number(m.month.slice(0, 4)) - Number(month.slice(0, 4))) * 12 + Number(m.month.slice(5)) - Number(month.slice(5)))}>
                <em>{m.spent ? rupees(m.spent) : ''}</em>
                <span><b className={budget && m.spent > budget ? 'over' : ''} style={{ height: `${(m.spent / peak) * 100}%` }} /></span>
                {new Date(`${m.month}-01T12:00`).toLocaleDateString('en-GB', { month: 'short' })}
              </button>
            ))}
          </div>
        </section>
      </div>

      {bill && <FormModal title={bill.id ? 'Edit bill' : 'New bill'} onClose={() => setBill(null)}
        fields={[{ name: 'title', label: 'Bill', value: bill.title, required: true, placeholder: 'Rent' }, { name: 'amount', label: 'Amount (₹)', type: 'number', value: bill.amount ? String(bill.amount) : '', required: true }, { name: 'due', label: 'Day of the month (1 to 31)', type: 'number', value: String(bill.dueDay ?? 1), required: true }]}
        onSave={(v) => {
          const amount = Number(v.amount)
          if (!(amount > 0) || !v.title.trim()) return
          store.put('bills', { id: bill.id ?? crypto.randomUUID(), updatedAt: 0, title: v.title.trim(), amount, dueDay: Math.min(31, Math.max(1, Math.round(Number(v.due)) || 1)) })
        }} />}
      {kind !== null && <CategoryForm store={store} id={kind || undefined} onClose={() => setKind(null)} />}
      {saving && <FormModal title={saving.id ? 'Edit saving' : 'Save for something'} onClose={() => setSaving(null)}
        fields={[
          { name: 'title', label: 'What for?', value: saving.title, placeholder: 'A week by the sea' },
          { name: 'target', label: 'How much is needed (₹)', type: 'number', value: saving.target ? String(saving.target) : '' },
          { name: 'saved', label: 'Saved so far (₹)', type: 'number', value: String(saving.id ? progressOf(saving as Goal, store.state).current : 0) },
        ]}
        onSave={(v) => {
          const target = Number(v.target)
          if (!v.title || !(target > 0)) return
          const goal: Goal = { id: crypto.randomUUID(), updatedAt: 0, category: 'money', unit: '₹', current: 0, ...saving, title: v.title, target }
          // Anything a linked habit already counted stays counted; only the rest is stored.
          store.put('goals', { ...goal, current: Math.max(0, Number(v.saved) || 0) - counted(goal, store.state) })
        }} />}
      {keeping && <ReceiptKeep receipt={keeping.receipt} from={keeping.from} onDone={() => { saidSaved(keeping.receipt.file); setKeeping(null); setPrinted((n) => n + 1) }} />}
      {editing && <EntryForm categories={categories} entry={editing} onClose={() => setEditing(null)} onSave={(e) => {
        // A category picked from the extras joins the planner's own list.
        const extra = SUGGESTIONS.find((c) => c.id === e.category)
        if (extra && !store.state.spending.some((c) => c.id === extra.id)) store.patch((s) => ({ spending: [...s.spending, { id: extra.id, label: extra.label, icon: extra.icon, color: extra.color }] }))
        store.put('money', e); setMonth(e.day.slice(0, 7)); setPicked(null); setOnly(null) }} />}
      {budgeting && <FormModal title="Monthly budget" fields={[{ name: 'budget', label: 'How much for a month (₹)', type: 'number', value: budget ? String(budget) : '', required: true }]} onClose={() => setBudgeting(false)}
        onSave={(v) => { const n = Math.round(Number(v.budget)); if (n > 0) store.patch(() => ({ budget: n })) }} />}
    </div>
  )
}

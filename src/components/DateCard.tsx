import { Calendar, CalendarPlus, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { addMonths, monthDays } from '../lib/calendar'
import { dayKey } from '../lib/dates'

const WIDTH = 276

const format = (day: string, options: Intl.DateTimeFormatOptions) => new Date(`${day}T12:00`).toLocaleDateString('en-GB', options)
export const shortDate = (day: string) => format(day, { day: 'numeric', month: 'short', year: 'numeric' })

/** The inside of the card: a month of days, or the twelve months when its title is tapped. */
function Month({ value, onPick, onClear }: { value?: string; onPick: (day: string) => void; onClear?: () => void }) {
  const today = dayKey()
  const [shown, setShown] = useState(value || today)
  const [months, setMonths] = useState(false)
  const month = shown.slice(0, 7)
  const step = (by: number) => setShown(addMonths(shown, months ? by * 12 : by))
  return (
    <>
      <div className="date-head">
        <button type="button" className="title" aria-expanded={months} onClick={() => setMonths(!months)}>
          <b>{months ? shown.slice(0, 4) : format(shown, { month: 'long' })}</b>{!months && <small>{shown.slice(0, 4)}</small>}
          <ChevronDown size={14} />
        </button>
        <button type="button" className="arrow" onClick={() => step(-1)} aria-label={months ? 'Previous year' : 'Previous month'}><ChevronLeft size={16} /></button>
        <button type="button" className="arrow" onClick={() => step(1)} aria-label={months ? 'Next year' : 'Next month'}><ChevronRight size={16} /></button>
      </div>
      {months ? (
        <div className="date-months">
          {Array.from({ length: 12 }, (_, i) => {
            const key = `${shown.slice(0, 4)}-${String(i + 1).padStart(2, '0')}`
            return <button type="button" key={key} aria-pressed={key === month} onClick={() => { setShown(`${key}-01`); setMonths(false) }}>{format(`${key}-01`, { month: 'short' })}</button>
          })}
        </div>
      ) : (
        <div className="date-grid" key={month}>
          {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => <i key={d}>{d}</i>)}
          {monthDays(shown).map((d) => (
            <button type="button" key={d} className={`${d.startsWith(month) ? '' : 'out'} ${d === today ? 'today' : ''}`} aria-pressed={d === value} aria-label={format(d, { day: 'numeric', month: 'long', year: 'numeric' })} onClick={() => onPick(d)}>{Number(d.slice(8))}</button>
          ))}
        </div>
      )}
      <div className="date-foot">
        {onClear && <button type="button" className="clear" onClick={onClear}>Clear</button>}
        <button type="button" className="go-today" onClick={() => onPick(today)}>Today</button>
      </div>
    </>
  )
}

/** The app's date card. It floats over the page from a date field, or with `chip` from a small pill. */
export function DatePick({ label, value, onChange, clearable, chip, late }: { label: string; value?: string; onChange: (day: string) => void; clearable?: boolean; chip?: boolean; late?: boolean }) {
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  // Under its button, or above when it only fits there, and always inside the window.
  useLayoutEffect(() => {
    const el = card.current
    if (!open || !button.current || !el) return
    const r = button.current.getBoundingClientRect()
    const height = Math.min(el.offsetHeight, window.innerHeight - 16)
    const below = r.bottom + 6
    const top = below + height <= window.innerHeight - 8 ? below : r.top - 6 - height
    Object.assign(el.style, {
      top: `${Math.max(8, Math.min(top, window.innerHeight - height - 8))}px`,
      left: `${Math.max(8, Math.min(r.left + r.width / 2 - WIDTH / 2, window.innerWidth - WIDTH - 8))}px`,
    })
    const close = (e: Event) => e.target !== el && el.hidePopover()
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => { window.removeEventListener('scroll', close, true); window.removeEventListener('resize', close) }
  }, [open])

  const pick = (day: string) => { onChange(day); card.current?.hidePopover() }
  const trigger = { ref: button, type: 'button' as const, popoverTarget: id, 'aria-expanded': open }
  return (
    <>
      {chip ? (
        <div className={`date-chip ${value ? '' : 'none'} ${late ? 'late' : ''}`}>
          <button {...trigger} aria-label={value ? `${label}: ${shortDate(value)}` : label} title={label}>{value ? shortDate(value) : <CalendarPlus size={14} />}</button>
        </div>
      ) : (
        <button {...trigger} className="date-input" aria-label={`${label}: ${value ? shortDate(value) : 'not set'}`}>
          {value ? value.split('-').reverse().join('-') : 'dd-mm-yyyy'}
          <Calendar size={15} />
        </button>
      )}
      <div id={id} ref={card} popover="auto" className="date-card" role="group" aria-label={label} style={{ width: WIDTH }} onToggle={(e) => setOpen(e.newState === 'open')}>
        {open && <Month value={value} onPick={pick} onClear={clearable ? () => pick('') : undefined} />}
      </div>
    </>
  )
}

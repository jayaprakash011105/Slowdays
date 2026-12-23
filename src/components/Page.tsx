import { Square, SquareCheck } from 'lucide-react'
import { ClipboardEvent, KeyboardEvent, MouseEvent, Ref, useImperativeHandle, useLayoutEffect, useRef } from 'react'
import { addBox, Line, toBody, toLines } from '../lib/notes'

const ROW = 26

export interface PageHandle { box: () => void }

/** A ruled page written line by line, where any line can carry a checkbox. */
export default function Page({ body, onChange, ref }: { body: string; onChange: (body: string) => void; ref: Ref<PageHandle> }) {
  const lines = toLines(body)
  const sheet = useRef<HTMLDivElement>(null)
  /** The line last written on, and where the cursor should land after the next change. */
  const current = useRef(lines.length - 1)
  const next = useRef<{ at: number; caret?: number } | null>(null)

  const fields = () => sheet.current!.querySelectorAll('textarea')
  const put = (changed: Line[], at?: number, caret?: number) => {
    if (at !== undefined) next.current = { at, caret }
    onChange(toBody(changed))
  }
  const focus = (at: number, caret?: number) => {
    const field = fields()[at]
    if (!field) return
    field.focus()
    const end = caret ?? field.value.length
    field.setSelectionRange(end, end)
  }

  useLayoutEffect(() => {
    // Long lines wrap onto more rules.
    fields().forEach((f) => { f.style.height = `${ROW}px`; f.style.height = `${Math.max(ROW, f.scrollHeight)}px` })
    if (next.current) focus(next.current.at, next.current.caret)
    next.current = null
  })

  useImperativeHandle(ref, () => ({
    box: () => {
      const result = addBox(lines, Math.min(current.current, lines.length - 1))
      current.current = result.at
      put(result.lines, result.at)
    },
  }))

  const change = (at: number, text: string) => put(lines.map((l, i) => (i === at ? { ...l, text } : l)))

  const key = (at: number) => (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const { selectionStart: from, selectionEnd: to, value } = e.currentTarget
    const line = lines[at]
    if (e.key === 'Enter') {
      e.preventDefault()
      // Enter on an empty to-do ends the list.
      if (line.done !== undefined && !value) return put(lines.map((l, i) => (i === at ? { text: '' } : l)), at, 0)
      const below: Line = line.done === undefined ? { text: value.slice(to) } : { text: value.slice(to), done: false }
      put([...lines.slice(0, at), { ...line, text: value.slice(0, from) }, below, ...lines.slice(at + 1)], at + 1, 0)
    } else if (e.key === 'Backspace' && from === 0 && to === 0) {
      if (line.done !== undefined) { e.preventDefault(); put(lines.map((l, i) => (i === at ? { text: l.text } : l)), at, 0) }
      else if (at > 0) {
        e.preventDefault()
        const above = lines[at - 1]
        put([...lines.slice(0, at - 1), { ...above, text: above.text + value }, ...lines.slice(at + 1)], at - 1, above.text.length)
      }
    } else if (e.key === 'ArrowUp' && from === 0 && at > 0) { e.preventDefault(); focus(at - 1) }
    else if (e.key === 'ArrowDown' && from === value.length && at < lines.length - 1) { e.preventDefault(); focus(at + 1, 0) }
  }

  const paste = (at: number) => (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const text = e.clipboardData.getData('text').replace(/\r/g, '')
    if (!text.includes('\n')) return
    e.preventDefault()
    const { selectionStart: from, selectionEnd: to, value } = e.currentTarget
    const added = toLines(value.slice(0, from) + text + value.slice(to))
    if (lines[at].done !== undefined) added[0] = { text: added[0].text, done: lines[at].done }
    put([...lines.slice(0, at), ...added, ...lines.slice(at + 1)], at + added.length - 1)
  }

  /** Clicking any empty rule starts writing right there. */
  const startAt = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return
    e.preventDefault()
    const last = fields()[lines.length - 1]
    const below = e.clientY - last.getBoundingClientRect().bottom
    if (below < 0) return
    const more = Math.floor(below / ROW) + 1
    // An empty last line is already a free rule, so it counts as one of the gap.
    const blank = Array.from({ length: more }, (): Line => ({ text: '' }))
    current.current = lines.length + more - 1
    put([...lines, ...blank], current.current)
  }

  return (
    <div className="nb-lines" ref={sheet} onMouseDown={startAt}>
      {lines.map((l, i) => (
        <div key={i} className={l.done ? 'done' : ''}>
          {l.done !== undefined && (
            <button type="button" aria-label={l.done ? 'Untick' : 'Tick'} aria-pressed={l.done} onClick={() => put(lines.map((x, k) => (k === i ? { ...x, done: !x.done } : x)))}>
              {l.done ? <SquareCheck size={15} /> : <Square size={15} />}
            </button>
          )}
          <textarea rows={1} aria-label={`Line ${i + 1}`} placeholder={lines.length === 1 ? (l.done === undefined ? 'Keep writing…' : 'To do') : undefined} value={l.text}
            onFocus={() => { current.current = i }} onKeyDown={key(i)} onPaste={paste(i)} onChange={(e) => change(i, e.target.value.replace(/\n/g, ''))} />
        </div>
      ))}
    </div>
  )
}

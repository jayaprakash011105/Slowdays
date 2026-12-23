import { PointerEvent, ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Vision } from '../lib/state'

/** How far in from the card's edge the push pin sits. */
const INSET = 18
const TILTS = [-3, 2, -6, 4, -2, 5]

export const PHONE = 700

interface Props {
  visions: Vision[]
  /** The pairs of cards a string joins. */
  links: [string, string][]
  /** Ties two cards together, or unties them if they already are. */
  onLink: (a: string, b: string) => void
  /** The face of a card. */
  card: (v: Vision) => ReactNode
  className: (v: Vision) => string
  onMove: (id: string, x: number, y: number) => void
  onOpen: (id: string) => void
}

/** A dotted sheet with cards pinned anywhere on it, joined by whichever strings you tie. */
export default function VisionCanvas({ visions, links, onLink, card, className, onMove, onOpen }: Props) {
  const sheet = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null)
  /** The pin a new string starts from, and where its loose end is while being pulled. */
  const [tying, setTying] = useState<{ id: string; x?: number; y?: number } | null>(null)

  useEffect(() => {
    if (!tying) return
    const stop = (e: KeyboardEvent) => { if (e.key === 'Escape') setTying(null) }
    window.addEventListener('keydown', stop)
    return () => window.removeEventListener('keydown', stop)
  }, [tying])

  useLayoutEffect(() => {
    const el = sheet.current!
    const fit = () => setWidth(el.clientWidth)
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  const phone = width < PHONE
  const [w, h] = phone ? [Math.min(150, width * .44), 208] : [210, 284]
  const across = Math.max(2, Math.min(4, Math.floor(width / (w + 70))))
  const free = Math.max(0, width - w - 24)
  /** Sticky notes are square. */
  const tall = (v: Vision) => (v.kind === 'note' ? w : h)

  const places = visions.map((v, i) => {
    const column = i % across
    const home = { left: 12 + (column / (across - 1)) * free, top: 40 + Math.floor(i / across) * (h + 90) + (column % 2) * 70 }
    const left = v.x === undefined ? home.left : 12 + v.x * free
    const top = v.y ?? home.top
    return { v, i, ...(drag?.id === v.id ? { left: drag.x, top: drag.y } : { left, top }) }
  })
  const height = Math.max(560, ...places.map((p) => p.top + tall(p.v) + 100))

  const middle = (p: (typeof places)[number]) => ({ x: p.left + w / 2, y: p.top + tall(p.v) / 2 })

  /** The pin slides round its card's edge to face whatever it is tied to; an untied card is pinned at the top. */
  const pin = (p: (typeof places)[number]) => {
    const from = middle(p)
    const towards = links.flatMap(([a, b]) => (a === p.v.id ? [b] : b === p.v.id ? [a] : [])).flatMap((id) => places.filter((q) => q.v.id === id).map(middle))
    if (tying?.id === p.v.id && tying.x !== undefined) towards.push({ x: tying.x, y: tying.y! })
    let dx = 0
    let dy = 0
    for (const to of towards) {
      const far = Math.hypot(to.x - from.x, to.y - from.y) || 1
      dx += (to.x - from.x) / far
      dy += (to.y - from.y) / far
    }
    // Strings pulling in opposite directions cancel out, so the pin goes back to the top.
    if (Math.hypot(dx, dy) < .2) [dx, dy] = [0, -1]
    const turn = (TILTS[p.i % TILTS.length] * Math.PI) / 180
    const cos = Math.cos(turn)
    const sin = Math.sin(turn)
    const across = dx * cos + dy * sin
    const down = dy * cos - dx * sin
    const reach = Math.min((w / 2 - INSET) / Math.abs(across || 1e-6), (tall(p.v) / 2 - INSET) / Math.abs(down || 1e-6))
    return { x: from.x + (across * cos - down * sin) * reach, y: from.y + (across * sin + down * cos) * reach }
  }
  const pins = places.map((p) => ({ id: p.v.id, title: p.v.title, ...pin(p) }))
  const at = (id: string) => pins.find((p) => p.id === id)
  const strings = links.flatMap(([a, b]) => {
    const from = at(a)
    const to = at(b)
    return from && to ? [{ a, b, from, to }] : []
  })
  const source = tying && at(tying.id)

  const tie = (id: string) => {
    if (tying && tying.id !== id) onLink(tying.id, id)
    setTying(null)
  }

  /** Pull a string from this pin and drop it on a card; or just tap the pin, then tap the other card. */
  const pull = (id: string) => (e: PointerEvent<HTMLElement>) => {
    if (e.button) return
    e.preventDefault()
    if (tying && tying.id !== id) return tie(id)
    const from = { x: e.clientX, y: e.clientY }
    let pulled = false
    const move = (m: globalThis.PointerEvent) => {
      if (!pulled && Math.hypot(m.clientX - from.x, m.clientY - from.y) < 6) return
      pulled = true
      const box = sheet.current!.getBoundingClientRect()
      setTying({ id, x: m.clientX - box.left, y: m.clientY - box.top })
    }
    const up = (u: globalThis.PointerEvent) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      if (u.type !== 'pointerup') return setTying(null)
      if (!pulled) return setTying((t) => (t?.id === id ? null : { id }))
      const target = document.elementsFromPoint(u.clientX, u.clientY).map((x) => x.closest<HTMLElement>('[data-id]')?.dataset.id).find((x) => x && x !== id)
      if (target) onLink(id, target)
      setTying(null)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  const hold = (p: (typeof places)[number]) => (e: PointerEvent<HTMLElement>) => {
    if (e.button || (e.target as HTMLElement).closest('.vb-back')) return
    const from = { x: e.clientX, y: e.clientY }
    let at: { x: number; y: number } | null = null
    const move = (m: globalThis.PointerEvent) => {
      const dx = m.clientX - from.x
      const dy = m.clientY - from.y
      if (!at && Math.hypot(dx, dy) < 6) return
      at = { x: Math.min(12 + free, Math.max(12, p.left + dx)), y: Math.max(12, p.top + dy) }
      setDrag({ id: p.v.id, ...at })
    }
    const up = (u: globalThis.PointerEvent) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      setDrag(null)
      if (!at) {
        if (u.type !== 'pointerup') return
        if (tying) tie(p.v.id)
        else onOpen(p.v.id)
      } else if (u.type === 'pointerup') onMove(p.v.id, free ? (at.x - 12) / free : 0, at.y)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  return (
    <div ref={sheet} className={`vb-canvas ${tying ? 'tying' : ''}`} style={{ height }} onPointerDown={(e) => { if (e.target === e.currentTarget) setTying(null) }}>
      {width > 0 && places.map((p) => (
        <article key={p.v.id} data-id={p.v.id} className={`${className(p.v)} ${drag?.id === p.v.id ? 'dragging' : ''}`} onPointerDown={hold(p)}
          style={{ left: p.left, top: p.top, width: w, height: tall(p.v), rotate: `${TILTS[p.i % TILTS.length]}deg`, animationDelay: `${p.i * .07}s` }}>
          {card(p.v)}
          {p.v.note && <p className="vb-scrawl">{p.v.note}</p>}
        </article>
      ))}
      <svg className="vb-string" width={width} height={height} aria-hidden="true">
        {strings.map(({ a, b, from, to }) => <line key={`${a} ${b}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />)}
        {source && tying.x !== undefined && <line className="loose" x1={source.x} y1={source.y} x2={tying.x} y2={tying.y} />}
      </svg>
      {pins.map((p) => (
        <button key={p.id} data-id={p.id} className="vb-knot" style={{ left: p.x, top: p.y }} aria-pressed={tying?.id === p.id}
          onPointerDown={pull(p.id)} onClick={(e) => { if (!e.detail) tying ? tie(p.id) : setTying({ id: p.id }) }}
          aria-label={tying && tying.id !== p.id ? `Tie the string to ${p.title}` : `Tie a string from ${p.title}`} title="Drag to another card to join them" />
      ))}
    </div>
  )
}

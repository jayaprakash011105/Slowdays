import { useEffect, useRef } from 'react'
import { ease, pageCurl } from '../lib/pageCurl'

const TIME = 1600
const GAP = 210
/** A slow frame moves the sheets on by no more than this, so they never leap. */
const STEP = 34

/** `at` is how long the sheet has been turning; negative while it waits its turn. */
type Sheet = { back: boolean; at: number }

function paint(g: CanvasRenderingContext2D, progress: number, back: boolean, hinge: number, width: number, height: number) {
  const e = ease(progress)
  const points = pageCurl(back ? 1 - e : e, width)
  const at = points.map((p) => {
    const near = 2400 / (2400 - p.z)
    // Only part of the perspective height, so the page stays inside the book.
    const grow = ((near - 1) * height) / 6
    return { x: hinge + p.x * near, top: 4 - grow, bottom: height - 4 + grow, angle: p.angle }
  })
  const lift = Math.sin(Math.PI * e)
  g.globalAlpha = Math.min(1, progress / 0.12, (1 - progress) / 0.16)

  // The shadow the raised page casts on the one below.
  const edge = at[at.length - 1].x
  const shade = g.createLinearGradient(edge - 50, 0, edge + 50, 0)
  shade.addColorStop(0, 'rgba(70,45,20,0)')
  shade.addColorStop(0.5, `rgba(70,45,20,${0.2 * lift})`)
  shade.addColorStop(1, 'rgba(70,45,20,0)')
  g.fillStyle = shade
  g.fillRect(edge - 50, 4, 100, height - 8)

  // Slices are opaque and overlap a little, so no joints show.
  for (let i = 0; i < at.length - 1; i++) {
    const a = at[i]
    const b = at[i + 1]
    const tilt = Math.abs(Math.sin(b.angle))
    const light = 250 - tilt * 24 - (i < 3 ? (3 - i) * 5 : 0)
    g.fillStyle = `rgb(${light + 2},${light - 3},${light - 15})`
    const over = Math.sign(b.x - a.x) * 0.7
    g.beginPath()
    g.moveTo(a.x, a.top)
    g.lineTo(b.x + over, b.top)
    g.lineTo(b.x + over, b.bottom)
    g.lineTo(a.x, a.bottom)
    g.fill()
  }

  // Ruled lines and the edges follow the bend.
  const line = (from: number, color: string) => {
    g.strokeStyle = color
    g.beginPath()
    at.forEach((p, i) => {
      if (from > 0 && from < 1 && (i < 4 || i > at.length - 5)) return
      const y = p.top + (p.bottom - p.top) * from
      if (i === 0 || (from > 0 && from < 1 && i === 4)) g.moveTo(p.x, y)
      else g.lineTo(p.x, y)
    })
    g.stroke()
  }
  g.lineWidth = 1
  for (let k = 3; k < 12; k++) line(k / 13, 'rgba(150,125,90,.16)')
  line(0, 'rgba(120,95,60,.3)')
  line(1, 'rgba(120,95,60,.3)')
  const tip = at[at.length - 1]
  g.beginPath()
  g.moveTo(tip.x, tip.top)
  g.lineTo(tip.x, tip.bottom)
  g.stroke()
  g.globalAlpha = 1
}

/** Turns pages on a canvas laid over the open book. */
export function usePageTurns() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const sheets = useRef<Sheet[]>([])
  const frame = useRef(0)
  const last = useRef(0)
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const draw = (now: number) => {
    const el = canvas.current
    const g = el?.getContext('2d')
    if (!el || !g) return
    const dpr = window.devicePixelRatio || 1
    const w = el.clientWidth
    const h = el.clientHeight
    if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
      el.width = Math.round(w * dpr)
      el.height = Math.round(h * dpr)
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, w, h)
    // On a phone the two pages are stacked, so the hinge is the left edge.
    const narrow = matchMedia('(max-width: 700px)').matches
    const hinge = narrow ? 0 : w / 2
    const step = last.current ? Math.min(STEP, now - last.current) : 0
    last.current = now
    sheets.current = sheets.current.filter((s) => (s.at += step) < TIME)
    // Newest first, so the sheet that left first stays on top.
    for (const s of [...sheets.current].reverse()) {
      const progress = s.at / TIME
      if (progress > 0) paint(g, progress, s.back, hinge, w - hinge - 6, h)
    }
    frame.current = sheets.current.length ? requestAnimationFrame(draw) : 0
    if (!frame.current) last.current = 0
  }

  const turn = (back: boolean, count: number) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    for (let i = 0; i < count; i++) sheets.current.push({ back, at: -i * GAP })
    if (!frame.current) frame.current = requestAnimationFrame(draw)
  }

  return { canvas, turn }
}

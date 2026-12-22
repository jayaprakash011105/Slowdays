import { PointerEvent } from 'react'
import { Store } from '../../lib/store'

const TARGET = 8
const STARS = Array.from({ length: 34 }, (_, i) => [(i * 89) % 100, (i * 37) % 78, 1 + (i % 3) * 0.6])

const DIAL = { cx: 110, cy: 110, r: 88 }

export function SleepCard({ store, days, onSet }: { store: Store; days: string[]; onSet: (hours: number) => void }) {
  const today = days[days.length - 1]
  const hours = store.state.sleep[today] ?? 0
  const angle = Math.PI * (1 - hours / 12)
  const x = DIAL.cx + DIAL.r * Math.cos(angle)
  const y = DIAL.cy - DIAL.r * Math.sin(angle)

  const drag = (e: PointerEvent<SVGSVGElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const box = e.currentTarget.getBoundingClientRect()
    const scale = box.width / 220
    const dx = (e.clientX - box.left) / scale - DIAL.cx
    const dy = DIAL.cy - (e.clientY - box.top) / scale
    const a = dy < 0 ? (dx < 0 ? Math.PI : 0) : Math.atan2(dy, dx)
    onSet(Math.round((1 - a / Math.PI) * 24) / 2)
  }

  return (
    <section className="card sleep">
      <header><h2>Sleep</h2><p>{hours === 0 ? 'Last night?' : hours >= TARGET ? 'Well rested' : `${TARGET - hours}h short of ${TARGET}h`}</p></header>
      {STARS.map(([x, y, r], i) => <i key={i} className="star" style={{ left: `${x}%`, top: `${y}%`, width: r * 1.6, height: r * 1.6, animationDelay: `${(i % 9) * 0.5}s` }} />)}
      <svg className="dial" viewBox="0 0 220 140" onPointerDown={drag} onPointerMove={drag} role="slider" tabIndex={0} aria-label="Hours slept" aria-valuemin={0} aria-valuemax={12} aria-valuenow={hours}
        onKeyDown={(e) => {
          const step = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 0.5 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -0.5 : 0
          if (step) { e.preventDefault(); onSet(Math.min(12, Math.max(0, hours + step))) }
        }}>
        <defs><linearGradient id="night-arc" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#8f74e0" /><stop offset="1" stopColor="#f3d6c4" /></linearGradient></defs>
        {Array.from({ length: 13 }, (_, i) => <circle key={i} cx={110 - 74 * Math.cos((i / 12) * Math.PI)} cy={110 - 74 * Math.sin((i / 12) * Math.PI)} r="1.2" fill="#ffffff70" />)}
        <path d="M22 110a88 88 0 0 1 176 0" stroke="#ffffff26" strokeWidth="9" fill="none" strokeLinecap="round" />
        {hours > 0 && <path d={`M22 110A88 88 0 0 1 ${x} ${y}`} stroke="url(#night-arc)" strokeWidth="9" fill="none" strokeLinecap="round" />}
        <circle className="moon-halo" cx={x} cy={y} r="18" fill="#ffffff22" /><circle cx={x} cy={y} r="12" fill="#eef0ff" /><circle cx={x - 4} cy={y - 3} r="3" fill="#cdd0e8" /><circle cx={x + 4} cy={y + 2} r="2.2" fill="#cdd0e8" /><circle cx={x - 2} cy={y + 6} r="1.6" fill="#cdd0e8" />
        <text x="110" y="100" textAnchor="middle" className="hours">{hours}<tspan className="unit">h</tspan></text>
        <text x="110" y="124" textAnchor="middle" className="hint">Drag the moon</text>
      </svg>
      <div className="week">
        {days.map((d) => (
          <div key={d}><i><b style={{ height: `${Math.min(100, ((store.state.sleep[d] ?? 0) / 9) * 100)}%` }} /></i>{'SMTWTFS'[new Date(`${d}T12:00`).getDay()]}</div>
        ))}
      </div>
    </section>
  )
}

import { Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { GLASS_L, litres, WATER_MAX_L } from '../../lib/habits'

const GLASS = 'M62 70h136l-17 196q-2 14-18 14H97q-16 0-18-14Z'
/** A wave two glass-widths long, so sliding it by one width loops seamlessly. */
const wave = (amp: number) => `M0 0${' q 20 ' + -amp + ' 40 0 t 40 0'.repeat(1)}${' t 40 0'.repeat(10)} V260 H0Z`
const BUBBLES = [[96, 3, 0], [118, 2, 1.3], [152, 2.5, 2.1], [170, 2, 0.6], [134, 1.8, 3]]
const SPLASH = Array.from({ length: 26 }, (_, i) => [((i * 17) % 34) - 17, (i * 7) % 70, 1.5 + (i % 3)])

export function WaterCard({ amount, goal, onChange }: { amount: number; goal: number; onChange: (n: number) => void }) {
  const [pour, setPour] = useState(0)
  const full = amount >= WATER_MAX_L
  const level = Math.min(1, amount / goal)
  const surface = 272 - level * 180

  return (
    <section className="card water">
      <h2>Drink water</h2>
      <p><b>{litres(amount)} of {litres(goal)}</b> litres</p>
      <div className="water-stage">
        <svg viewBox="0 0 260 300" aria-hidden="true">
          <defs>
            <clipPath id="glass"><path d={GLASS} /></clipPath>
            <linearGradient id="h2o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fc0e8" /><stop offset="1" stopColor="#3f7fb8" /></linearGradient>
          </defs>
          <ellipse cx="130" cy="284" rx="78" ry="7" fill="#2b5a8522" />
          <path d={GLASS} fill="#ffffff40" />
          <g clipPath="url(#glass)">
            <g className="surface" style={{ translate: `0 ${level ? surface : 300}px` }}>
              <path className="wave back" d={wave(10)} fill="#a9d0ee" />
              <path className="wave" d={wave(7)} fill="url(#h2o)" />
              <ellipse cx="130" cy="0" rx="68" ry="7" fill="#cfe8fb" opacity=".75" />
              {BUBBLES.map(([x, r, d], i) => <circle key={i} className="rise" style={{ animationDelay: `${d}s` }} cx={x} cy="120" r={r} fill="#fff" />)}
              {[[96, -4, -14], [124, 2, 9], [152, -5, -5]].map(([x, y, a], i) => (
                <g key={i} className="ice" style={{ animationDelay: `${-i * 0.9}s` }}>
                  <g transform={`rotate(${a} ${x + 15} ${y + 13})`}>
                    <rect x={x} y={y - 8} width="30" height="27" rx="8" fill="#e8f5ffc4" stroke="#fff" strokeWidth="1.5" />
                    <path d={`M${x + 6} ${y}q4-6 12-4`} stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                  </g>
                </g>
              ))}
            </g>
            {pour > 0 && (
              <g key={pour} className="splash">
                {SPLASH.map(([x, y, r], i) => <circle key={i} style={{ animationDelay: `${0.45 + (i % 9) * 0.07}s` }} cx={150 + x} cy={Math.min(250, surface + 8 + y)} r={r} fill="#fff" />)}
              </g>
            )}
          </g>
          <ellipse cx="130" cy="270" rx="48" ry="5" fill="#ffffff66" />
          <path d={GLASS} fill="none" stroke="#8fb4cf" strokeWidth="2" />
          <path d="M76 86l13 172" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".65" />
          <ellipse cx="130" cy="70" rx="68" ry="8" fill="#ffffff55" stroke="#8fb4cf" strokeWidth="1.5" />
          {[108, 132, 156, 180, 204, 228].map((y, i) => <path key={y} d={`M${179 - i * 2} ${y}h${i % 2 ? 9 : 15}`} stroke="#fff" strokeWidth="2" opacity=".85" />)}
          {pour > 0 && (
            <g key={`jug${pour}`}>
              <path className="stream" d={`M170 40C148 44 154 ${Math.max(60, surface - 80)} 142 ${Math.max(70, surface)}`} stroke="#86bfe9" strokeWidth="7" fill="none" strokeLinecap="round" />
              <g className="jug">
                <path d="M196 6c0-24 34-24 34 2" fill="none" stroke="#a5c4dc" strokeWidth="5" />
                <path d="M170 8h68q4 0 3 5l-9 40q-2 9-11 9h-30q-10 0-12-9l-5-28-10-12q-3-5 6-5Z" fill="#f2f9ffe0" stroke="#a5c4dc" strokeWidth="2" />
                <path d="M172 31q16 6 32 0t33-1l-6 24q-2 6-8 6h-32q-7 0-9-7Z" fill="#7fb7e6" />
                <path d="M206 52q10 4 20-1" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
              </g>
            </g>
          )}
        </svg>
      </div>
      <div className="water-actions">
        <button className="round" onClick={() => onChange(amount - GLASS_L)} disabled={amount <= 0} aria-label="Remove 250 ml"><Minus size={17} /></button>
        <button className="pour" disabled={full} onClick={() => { setPour(pour + 1); onChange(amount + GLASS_L) }}>{full ? `${WATER_MAX_L} L is enough for today` : <><Plus size={16} /> Pour 250 ml</>}</button>
      </div>
    </section>
  )
}

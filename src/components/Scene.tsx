import { useEffect, useRef } from 'react'

export type Phase = 'dawn' | 'day' | 'dusk' | 'night'

export const phaseFor = (hour: number): Phase =>
  hour >= 5 && hour < 12 ? 'dawn' : hour >= 12 && hour < 17 ? 'day' : hour >= 17 && hour < 20 ? 'dusk' : 'night'

const PALETTE = {
  dawn: { sky: ['#9fb8e0', '#fbe0cc'], far: '#bccbbd', mid: '#8fae8c', near: '#5d8560', deep: '#47704f', tree: '#6b8f72', water: '#f6e0d6', sun: '#ffdca6', at: [360, 215] },
  day: { sky: ['#6eabdc', '#eaf3ea'], far: '#a6c8ad', mid: '#7fae84', near: '#578c5b', deep: '#3f6f4a', tree: '#5f9069', water: '#d9ebf0', sun: '#ffdf86', at: [1058, 150] },
  dusk: { sky: ['#5a5490', '#f5a679'], far: '#8d7598', mid: '#66607a', near: '#47505c', deep: '#323e48', tree: '#4a4a66', water: '#e6a594', sun: '#ffc478', at: [1092, 212] },
  night: { sky: ['#121a3b', '#3a4b78'], far: '#33436a', mid: '#27425a', near: '#1c3342', deep: '#132532', tree: '#1d3547', water: '#3f547f', sun: '#eef0ff', at: [860, 105] },
} as const

const STARS = Array.from({ length: 70 }, (_, i) => [(i * 197) % 1240, (i * 83) % 210, 0.7 + (i % 3) * 0.6])
const TUFTS = Array.from({ length: 70 }, (_, i) => [(i * 137) % 1240, 365 + ((i * 29) % 82)])

const pine = 'M0-56 16-24H8l13 24H4v10h-8V0h-17l13-24h-8Z'

export default function Scene({ phase, narrow }: { phase: Phase; narrow: boolean }) {
  const c = PALETTE[phase]
  // A phone shows a narrow slice, so the sun, cloud, boat and house are gathered into it.
  const [sx, sy] = narrow ? [852, 185] : c.at
  const lit = phase === 'night' || phase === 'dusk'
  const night = phase === 'night'
  // The sun rises when the page opens, then travels in an arc whenever the time of day changes.
  const sun = useRef<SVGGElement>(null)
  const last = useRef<Phase | null>(null)
  useEffect(() => {
    const from = last.current
    last.current = phase
    if (from === phase || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (!from) sun.current?.animate([{ transform: 'translateY(190px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 2600, easing: 'cubic-bezier(.22, .8, .3, 1)' })
    // Ease out on the way up and in on the way down: no stop at the top while it keeps moving across.
    else sun.current?.animate([{ transform: 'translateY(0)', easing: 'cubic-bezier(.61, 1, .88, 1)' }, { transform: 'translateY(-90px)', easing: 'cubic-bezier(.12, 0, .39, 0)' }, { transform: 'translateY(0)' }], { duration: 2600, composite: 'add' })
  }, [phase])
  return (
    <svg className="scene-art" viewBox={narrow ? '650 0 400 450' : '0 0 1240 450'} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.sky[0]} />
          <stop offset="0.7" stopColor={c.sky[1]} />
        </linearGradient>
        <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.near} />
          <stop offset="1" stopColor={c.deep} />
        </linearGradient>
        <radialGradient id="glow" className="sun-glow">
          <stop offset="0" stopColor={c.sun} stopOpacity="0.85" />
          <stop offset="1" stopColor={c.sun} stopOpacity="0" />
        </radialGradient>
        {/* a circle slides across the sun to carve it into a crescent */}
        <mask id="crescent" maskUnits="userSpaceOnUse" x="-40" y="-40" width="80" height="80">
          <rect x="-40" y="-40" width="80" height="80" fill="#fff" />
          <circle className="moon-bite" r="27" fill="#000" style={{ transform: night ? 'translate(13px, -8px)' : 'translate(64px, -40px)' }} />
        </mask>
      </defs>
      <rect width="1240" height="450" fill="url(#sky)" />
      <g style={{ opacity: night ? 1 : 0 }}>
        {STARS.map(([x, y, r], i) => <circle key={i} className="twinkle" style={{ animationDelay: `${i % 7}s` }} cx={x} cy={y} r={r} fill="#fff" />)}
      </g>
      <g className="orbit-x" style={{ transform: `translateX(${sx}px)` }}>
        <g className="orbit-y" style={{ transform: `translateY(${sy}px)` }}>
          <g ref={sun}>
            <g className="sun-rays" style={{ opacity: night ? 0 : 1 }}>
              <g className="rays" fill={c.sun} opacity="0.2">
                {Array.from({ length: 16 }, (_, i) => <path key={i} transform={`rotate(${i * 22.5})`} d="M0 0 330-9v18Z" />)}
              </g>
            </g>
            <circle r="80" fill="url(#glow)" />
            <circle className="sun-disk" r="32" fill={c.sun} mask="url(#crescent)" />
          </g>
        </g>
      </g>

      <g fill="#fff" style={{ opacity: lit ? 0.18 : 0.92 }}>
        {(narrow ? [[800, 165, 1.15], [668, 250, 0.55], [990, 232, 0.6]] : [[-20, 190, 0.9], [452, 162, 1.45], [1160, 118, 0.9], [1150, 196, 1.1]]).map(([x, y, s], i) => (
          <g key={i} className="drift" style={{ animationDelay: `${-i * 11}s` }}>
            <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 30a22 22 0 0 1 26-22 30 30 0 0 1 55-2 24 24 0 0 1 35 24z" />
          </g>
        ))}
      </g>

      {/* hot air balloon */}
      <g transform="translate(678 170)" style={{ display: narrow ? 'none' : undefined }}>
        <g className="bob">
          <path d="M0-44c22 0 30 17 28 30C26 2 12 12 7 24H-7C-12 12-26 2-28-14-30-27-22-44 0-44Z" fill="#f4e4d0" />
          <path d="M0-44c-7 0-11 17-11 30 0 16 6 26 8 38h6c2-12 8-22 8-38 0-13-4-30-11-30ZM-18-36c-7 6-11 14-10 22 2 15 14 26 21 38-4-14-11-24-12-38-1-9 0-17 1-22ZM18-36c7 6 11 14 10 22C26 1 14 12 7 24c4-14 11-24 12-38 1-9 0-17-1-22Z" fill="#cd6f5c" />
          <path d="M-28-17c18 8 38 8 56 0v8c-18 8-38 8-56 0Z" fill="#3f7d84" />
          <path d="M-6 24-4 36M6 24 4 36" stroke="#6b4a36" />
          <rect x="-6" y="35" width="12" height="10" rx="2" fill="#8a5a3c" />
        </g>
      </g>

      <g style={{ opacity: lit ? 0 : 1 }}>
        <g className="drift" stroke="#4d6178" strokeWidth="1.6" fill="none" transform={narrow ? 'translate(225 92)' : undefined}>
          <path d="M574 152q5-5 10 0 5-5 10 0M590 140q4-4 8 0 4-4 8 0M628 148q4-4 8 0 4-4 8 0M652 136q3-3 6 0 3-3 6 0" />
        </g>
      </g>

      <g transform="translate(0 -30)">
      {/* far hills and lake */}
      <path fill={c.far} d="M0 280c120-22 210-6 330 14s200-8 300-8 190 34 310 36v40H0ZM900 322c90-26 210-34 340-20v60H900Z" />
      <path fill={c.water} d="M110 322c220-10 520-6 780 0 120 4 250 2 350-4v60H110Z" />
      <g stroke="#fff" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" className="shimmer">
        <path d="M420 348h46M620 362h60M760 342h38M820 366h50M500 372h30" />
      </g>
      <g transform={narrow ? 'translate(790 354)' : 'translate(582 352)'}>
        <g className="bob">
          <path d="M-14 4h30l-6 8h-18Z" fill="#8d5243" />
          <path d="M0-26V2h-14ZM3-18 14 2H3Z" fill="#fff8ee" />
        </g>
      </g>

      {/* middle hill, pines and house */}
      <path fill={c.mid} d="M0 340c110-18 210-8 320 12 140 26 250 34 390 24s250-42 370-46 110 8 160 6v160H0Z" />
      <g fill={c.tree}>
        {[[146, 338, 0.9], [190, 340, 0.75], [228, 343, 0.8], [290, 348, 0.95], [351, 354, 0.85], [383, 358, 0.8], [958, 358, 0.55], [989, 356, 0.85], [1020, 355, 0.6], [1218, 348, 0.9], [1262, 345, 1], [1298, 345, 0.75], ...(narrow ? [[696, 356, 0.8], [722, 352, 1], [748, 358, 0.7]] : [])].map(([x, y, s], i) => (
          <path key={i} transform={`translate(${x > 1240 ? x - 60 : x} ${y}) scale(${s})`} d={pine} />
        ))}
      </g>
      <g transform={narrow ? 'translate(950 312)' : 'translate(1062 312)'}>
        <rect x="2" y="24" width="40" height="30" fill="#f6e8d4" />
        <rect x="31" y="2" width="7" height="16" fill="#8d4a3a" />
        <path d="M-6 27 22 2l28 25Z" fill="#a85440" />
        <rect x="8" y="33" width="10" height="10" fill={lit ? '#ffd477' : '#8fbbd2'} />
        <rect x="27" y="36" width="9" height="18" fill="#8a6a55" />
        <g fill="#fff" opacity="0.6">
          {[0, 1, 2].map((i) => <circle key={i} className="smoke" style={{ animationDelay: `${i * 1.3}s` }} cx="35" cy="-4" r={3 + i} />)}
        </g>
      </g>

      </g>

      {/* foreground */}
      <path fill="url(#ground)" d="M0 362c180-28 360-4 560 6s420-34 680-12v100H0Z" />
      <g stroke="#a9c99a" strokeOpacity={lit ? 0.12 : 0.26} strokeWidth="1.4" fill="none" strokeLinecap="round">
        {TUFTS.map(([x, y], i) => <path key={i} d={`M${x} ${y}l-4-10M${x + 3} ${y}v-13M${x + 6} ${y}l5-9`} />)}
      </g>
      <g style={{ opacity: night ? 0 : 1 }}>
      {[[466, 332, '#e88f4f'], [1060, 282, '#a98bd0'], [790, 326, '#e8c34f']].map(([x, y, color], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <g className="flutter" style={{ animationDelay: `${-i * 2}s` }} fill={color as string}>
            <path d="M0 0c-9-10-12 1-4 3-6 4 1 9 4 0 3 9 10 4 4 0 8-2 5-13-4-3Z" />
          </g>
        </g>
      ))}
      </g>
      <g style={{ opacity: lit ? 1 : 0 }}>
        {[[220, 390], [420, 372], [640, 404], [810, 384], [1010, 366], [1160, 402]].map(([x, y], i) => (
          <circle key={i} className="firefly" style={{ animationDelay: `${i * 0.9}s` }} cx={x} cy={y} r="3" fill="#ffe58a" />
        ))}
      </g>
    </svg>
  )
}

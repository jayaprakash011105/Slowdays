import { treeShape } from '../lib/tree'

type Leaf = { x: number; y: number; a: number; k: number; o: number }

function build(depth: number) {
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const branches: { d: string; w: number }[] = []
  const leaves: Leaf[] = []
  const grow = (x: number, y: number, angle: number, len: number, d: number) => {
    const x2 = x + Math.cos(angle) * len
    const y2 = y + Math.sin(angle) * len
    branches.push({ d: `M${x.toFixed(1)} ${y.toFixed(1)}Q${((x + x2) / 2 + (rnd() - 0.5) * 9).toFixed(1)} ${((y + y2) / 2).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`, w: d * 2.1 })
    if (d <= 2) for (let i = 0; i < (d === 1 ? 22 : 12); i++) leaves.push({ x: x2 + (rnd() - 0.5) * 36, y: y2 + (rnd() - 0.5) * 30, a: rnd() * 180, k: Math.floor(rnd() * 100), o: rnd() })
    if (d === 1) return
    grow(x2, y2, angle - 0.42 - rnd() * 0.25, len * 0.76, d - 1)
    grow(x2, y2, angle + 0.42 + rnd() * 0.25, len * 0.76, d - 1)
    if (d > 3) grow(x2, y2, angle + (rnd() - 0.5) * 0.3, len * 0.66, d - 2)
  }
  grow(130, 190, -Math.PI / 2 - 0.62, 40, depth)
  grow(130, 182, -Math.PI / 2 + 0.62, 40, depth)
  grow(130, 170, -Math.PI / 2, 44, depth)
  // A fixed shuffle, so new leaves appear all over the crown and old ones stay put.
  leaves.sort((a, b) => a.o - b.o)
  return { branches, leaves }
}

const TREES = [build(2), build(3), build(4)]
const LEAF = ['#4f8a5b', '#6aa870', '#93c78c']
const PINK = ['#e68aa6', '#f4b6c6', '#fbe0e6']

export default function Tree({ xp, shake }: { xp: number; shake: number }) {
  const shape = treeShape(xp)
  const { branches, leaves } = TREES[shape.depth - 2]
  const shown = leaves.slice(0, shape.leaves)
  return (
    <svg viewBox="6 8 248 262" aria-hidden="true">
      <ellipse cx="130" cy="248" rx="114" ry="16" fill="#5f9e6840" />
      <path d="M34 248c30-34 162-34 192 0Z" fill="#7cb87d" />
      <g key={shake} className={shake ? 'shaking' : ''}>
        {shape.seedling ? (
          <g>
            <path d={`M130 232Q126 ${222 - shape.pairs * 8} 130 ${218 - shape.pairs * 16}`} stroke="#5d8a4f" strokeWidth="4" fill="none" strokeLinecap="round" />
            {Array.from({ length: shape.pairs }, (_, i) => (
              <g key={i} className="petal-in" transform={`translate(129 ${218 - i * 16})`}>
                <path d="M0 0C-20 2-28-12-28-12S-6-18 0 0ZM0-4C20-2 28-16 28-16S6-22 0-4Z" fill={LEAF[1 + (i % 2)]} />
              </g>
            ))}
          </g>
        ) : (
          <g className="grown" style={{ transform: `scale(${shape.scale})` }}>
            <path d="M121 236c8-20 5-44 4-64h10c-1 22-2 44 6 64Z" fill="#8a6454" />
            {branches.map((b, i) => <path key={i} d={b.d} stroke="#8a6454" strokeWidth={b.w} fill="none" strokeLinecap="round" />)}
            {shown.map((p, i) => <ellipse key={i} className="petal" style={{ animationDelay: `${(i % 13) * -0.4}s` }} cx={p.x} cy={p.y} rx="9" ry="6" fill={p.k < shape.blossom * 100 ? PINK[p.k % 3] : LEAF[p.k % 3]} transform={`rotate(${p.a} ${p.x} ${p.y})`} />)}
          </g>
        )}
      </g>
      {shake > 0 && !shape.seedling && (
        <g key={`fall${shake}`} className="grown" style={{ transform: `scale(${shape.scale})` }}>
          {shown.filter((_, i) => i % 9 === 0).map((p, i) => <ellipse key={i} className="falling" style={{ animationDelay: `${(i % 8) * 0.12}s` }} cx={p.x} cy={p.y} rx="6" ry="4" fill={i % 2 ? PINK[i % 3] : LEAF[i % 3]} />)}
        </g>
      )}
    </svg>
  )
}

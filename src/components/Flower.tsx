type Bloom = 'daisy' | 'pansy' | 'spike' | 'tulip' | 'cosmos'

/** Which flower each habit grows, in the order habits are listed. */
const KINDS: Bloom[] = ['tulip', 'daisy', 'pansy', 'spike', 'cosmos', 'spike', 'tulip', 'cosmos', 'daisy', 'spike', 'pansy', 'tulip', 'daisy', 'pansy']

const ring = (n: number) => Array.from({ length: n }, (_, i) => (i * 360) / n)

function Head({ kind, color }: { kind: Bloom; color: string }) {
  if (kind === 'daisy')
    return (
      <>
        {ring(10).map((a, i) => <ellipse key={a} cx="30" cy="20" rx="6" ry="14" fill={color} opacity={i % 2 ? 0.75 : 1} transform={`rotate(${a} 30 34)`} />)}
        <circle cx="30" cy="34" r="7.5" fill="#f6c94f" />
        <circle cx="28" cy="32" r="2.5" fill="#fde59a" />
      </>
    )
  if (kind === 'cosmos')
    return (
      <>
        {ring(8).map((a) => <path key={a} d="M30 34C20 24 21 12 26 11l4 4 4-4c5 1 6 13-4 23Z" fill={color} opacity="0.92" transform={`rotate(${a} 30 34)`} />)}
        <circle cx="30" cy="34" r="6.5" fill="#f6c94f" />
      </>
    )
  if (kind === 'pansy')
    return (
      <>
        {ring(5).map((a, i) => <circle key={a} cx="30" cy="21" r="12" fill={color} opacity={i % 2 ? 0.78 : 1} transform={`rotate(${a} 30 34)`} />)}
        <circle cx="30" cy="34" r="8" fill="#4d4f8f" />
        {ring(5).map((a) => <circle key={a} cx="30" cy="28.5" r="1.3" fill="#fff" transform={`rotate(${a} 30 34)`} />)}
      </>
    )
  if (kind === 'tulip')
    return (
      <>
        <path d="M16 20c6 2 10 8 10 8l4 20C18 46 13 36 16 20ZM44 20c-6 2-10 8-10 8l-4 20c12-2 17-12 14-28Z" fill={color} />
        <path d="M30 12c10 9 11 26 0 36-11-10-10-27 0-36Z" fill={color} />
        <path d="M30 16c5 8 6 19 0 28-6-9-5-20 0-28Z" fill="#fff" opacity=".3" />
      </>
    )
  return (
    <>
      {Array.from({ length: 11 }, (_, i) => {
        const y = 6 + i * 5.4
        const w = 2 + i * 0.55
        return (
          <g key={i} fill={color}>
            <ellipse cx={30 - w * 0.8} cy={y + 2} rx={w * 0.8 + 1} ry="3.6" />
            <ellipse cx={30 + w * 0.8} cy={y} rx={w * 0.8 + 1} ry="3.6" opacity=".72" />
          </g>
        )
      })}
      <circle cx="30" cy="4" r="2.6" fill={color} />
    </>
  )
}

/** A bud until the habit is done, then that habit's own flower. */
export default function Flower({ color, variant, bloom, height = 100 }: { color: string; variant: number; bloom: boolean; height?: number }) {
  return (
    <svg className={`flower ${bloom ? 'bloom' : ''}`} viewBox="0 0 60 120" height={height} width={height / 2} aria-hidden="true">
      <path d="M30 120Q27 85 30 40" stroke="#58975f" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M29 98C8 98 5 82 5 82s20-4 24 16ZM30 84c21 0 25-16 25-16s-21-4-25 16Z" fill="#5fa068" />
      {bloom ? (
        <g className="head"><Head kind={KINDS[variant % KINDS.length]} color={color} /></g>
      ) : (
        <>
          <path d="M30 22c10 8 10 22 0 24-10-2-10-16 0-24Z" fill={color} />
          <path d="M19 36c1 10 6 13 11 13s10-3 11-13c-5 2-7 7-11 7s-6-5-11-7Z" fill="#4f8d58" />
        </>
      )}
    </svg>
  )
}

import { Vision } from '../lib/state'

const house = (x: number, y: number, fill: string) => (
  <g key={x}>
    <rect x={x} y={y} width="17" height="50" fill={fill} />
    <path d={`M${x} ${y}l8.5-9 8.5 9Z`} fill="#a8513f" />
    <path d={`M${x + 4} ${y + 8}h3v5h-3ZM${x + 10} ${y + 8}h3v5h-3Z`} fill="#5d4a55" />
  </g>
)

/** Drawn scenes for a wish that has no photo. */
export const SCENES = [
  { name: 'Sea at dusk', art: <><rect width="80" height="80" fill="#f7b28c" /><circle cx="40" cy="46" r="13" fill="#ffe3a8" /><path d="M0 52h80v28H0Z" fill="#7b6aa8" /><path d="M20 60h40M28 68h24" stroke="#ffd9b0" strokeWidth="2" /></> },
  { name: 'Mountain', art: <><rect width="80" height="80" fill="#cfe2f0" /><circle cx="62" cy="18" r="7" fill="#fff" /><path d="M0 62 26 26l18 26 12-16 24 30v14H0Z" fill="#7f97b5" /><path d="M26 26l8 12-8-3-7 5Z" fill="#fff" /><path d="M0 66q40-10 80 0v14H0Z" fill="#6f9a7a" /></> },
  { name: 'Old town', art: <><rect width="80" height="80" fill="#a9d4e8" />{house(4, 34, '#e9a26c')}{house(22, 24, '#f0d08a')}{house(42, 38, '#d9756a')}{house(60, 28, '#e9b98c')}<path d="M0 68h80v12H0Z" fill="#8f7a68" /></> },
  { name: 'Night sky', art: <><rect width="80" height="80" fill="#2c3563" />{[[12, 14], [30, 8], [46, 22], [68, 30], [20, 34], [58, 46], [8, 50]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.3" fill="#fff" />)}<circle cx="60" cy="16" r="9" fill="#ffe9b0" /><circle cx="56" cy="13" r="8" fill="#2c3563" /><path d="M0 64q24-16 46-2t34-4v22H0Z" fill="#1b2142" /><path d="M24 66l8-12 8 12Z" fill="#f2a65a" /></> },
  { name: 'Garden', art: <><rect width="80" height="80" fill="#f6e7c9" /><path d="M0 56q40-12 80 0v24H0Z" fill="#8fb27d" />{[[16, 46, '#d9756a'], [32, 38, '#e9a94f'], [50, 44, '#b4739f'], [66, 36, '#7a7fc4']].map(([x, y, c]) => <g key={x}><path d={`M${x} ${y}V66`} stroke="#4f7a4a" strokeWidth="2" /><circle cx={x} cy={y} r="7" fill={c as string} /><circle cx={x} cy={y} r="2.5" fill="#fff3c4" /></g>)}</> },
  { name: 'Home', art: <><rect width="80" height="80" fill="#dcecf2" /><path d="M16 42 40 22l24 20v28H16Z" fill="#f3d9b1" /><path d="M10 44 40 18l30 26" fill="none" stroke="#a8513f" strokeWidth="6" strokeLinejoin="round" /><rect x="34" y="50" width="12" height="20" rx="6" fill="#7b5b48" /><rect x="21" y="48" width="9" height="9" fill="#ffd97d" /><rect x="50" y="48" width="9" height="9" fill="#ffd97d" /><path d="M0 70h80v10H0Z" fill="#7fa36f" /></> },
]

export default function Picture({ vision }: { vision: Pick<Vision, 'id' | 'photo' | 'scene'> }) {
  if (vision.photo) return <img src={vision.photo} alt="" />
  const spare = [...vision.id].reduce((a, c) => a + c.charCodeAt(0), 0)
  return <svg viewBox="0 0 80 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{SCENES[(vision.scene ?? spare) % SCENES.length].art}</svg>
}

/** Shrinks a chosen photo so that many of them still fit in the browser's storage. */
export async function shrink(file: File, side = 640): Promise<string> {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, side / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', .74)
}

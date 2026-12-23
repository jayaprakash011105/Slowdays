import { useLayoutEffect, useRef } from 'react'
import { Receipt } from '../lib/receipt'

const ACROSS = 24
const DOWN = 8
const JAG = [0, 3.2, 1.1, 2.6, .4, 3.6, 1.7, 2.2]
const STAMP_AT = 2150
const END = 5200

type Point = [number, number]

/** The same number of points in every shape, so one can melt into the next. */
function shape(point: (x: number, y: number, side: string, i: number) => Point) {
  const all: Point[] = []
  for (let i = 0; i < ACROSS; i++) all.push(point((i / ACROSS) * 100, 0, 'top', i))
  for (let i = 0; i < DOWN; i++) all.push(point(100, (i / DOWN) * 100, 'right', i))
  for (let i = 0; i < ACROSS; i++) all.push(point(100 - (i / ACROSS) * 100, 100, 'bottom', i))
  for (let i = 0; i < DOWN; i++) all.push(point(0, 100 - (i / DOWN) * 100, 'left', i))
  return `polygon(${all.map(([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}%`).join(', ')})`
}
const zig = (i: number) => (i % 2 ? 2 : 0)

/** The top edge ragged as far as the tear has run, from the left. */
const torn = (reach: number) => shape((x, y, side, i) => {
  if (side === 'bottom') return [x, y - zig(i)]
  if (side === 'top' && x < reach) return [x, JAG[i % JAG.length]]
  return [x, y]
})

/** Part of the way into an uneven ball: 0 is flat, 1 is fully scrunched. Each stage folds differently. */
const squeeze = (much: number, stage: number) => {
  let n = stage * 3
  return shape((x, y) => {
    const angle = Math.atan2(y - 50, x - 50)
    const fold = ((n++ * 7) % 5) - 2
    const reach = 30 * (1 + fold * .09)
    const crinkle = fold * 4 * much * (1 - much)
    return [x + (50 + Math.cos(angle) * reach - x) * much + crinkle, y + (50 + Math.sin(angle) * reach - y) * much - crinkle]
  })
}

/** Flat facets that read as a ball of scrunched paper. */
const FACETS: [string, string][] = [
  ['50,3 78,12 58,34', '#fefdf8'], ['78,12 96,38 58,34', '#e6e1d3'], ['96,38 74,52 58,34', '#f4f0e4'], ['96,38 93,70 74,52', '#d3cdbd'],
  ['93,70 72,93 66,66', '#e9e4d6'], ['74,52 93,70 66,66', '#f8f5ea'], ['72,93 42,97 66,66', '#cec8b8'], ['42,97 40,68 66,66', '#efebdd'],
  ['42,97 13,82 40,68', '#e0dbcb'], ['13,82 3,54 28,48', '#f6f3e8'], ['13,82 28,48 40,68', '#d8d2c2'], ['3,54 10,23 28,48', '#e4dfd0'],
  ['10,23 31,7 36,29', '#f9f6ec'], ['31,7 50,3 58,34', '#dcd7c7'], ['31,7 58,34 36,29', '#f1ede0'], ['10,23 36,29 28,48', '#ece8da'],
  ['28,48 36,29 58,34', '#fdfbf4'], ['28,48 58,34 74,52', '#e2ddce'], ['28,48 74,52 40,68', '#f3efe3'], ['40,68 74,52 66,66', '#ddd7c7'],
]

/**
 * The receipt tears along the printer from left to right, comes forward and is stamped, then
 * scrunches into a ball that is tossed into the bin.
 */
export default function ReceiptKeep({ receipt, from, onDone }: { receipt: Receipt; from: DOMRect; onDone: () => void }) {
  const stage = useRef<HTMLDialogElement>(null)
  const done = useRef(onDone)
  done.current = onDone

  useLayoutEffect(() => {
    const dialog = stage.current!
    if (!dialog.open) dialog.showModal()
    const find = (selector: string) => dialog.querySelector<HTMLElement>(selector)!
    const move = find('.rk-move')
    const paper = find('.rk-paper')
    const bin = find('.rk-bin')

    move.style.width = find('.rk-stub').style.width = `${from.width}px`
    const height = move.offsetHeight
    const page = document.documentElement.clientWidth
    const left = (page - from.width) / 2
    const top = Math.max(16, (window.innerHeight - height) / 2 - 30)
    Object.assign(move.style, { left: `${left}px`, top: `${top}px` })
    Object.assign(find('.rk-stub').style, { left: `${from.left}px`, top: `${from.top - 6}px` })
    const fit = Math.min(1.08, (window.innerHeight - 140) / height)
    const binX = Math.min(page - 90, page / 2 + 220)
    Object.assign(bin.style, { left: `${binX - 36}px`, top: `${window.innerHeight - 120}px` })

    const start = { x: from.left - left, y: from.top - top }
    const toBin = { x: binX - page / 2, y: window.innerHeight - 92 - (top + height / 2) }
    const at = (x: number, y: number, scale: number, turn = 0) => `translate(${x}px, ${y}px) scale(${scale}) rotate(${turn}deg)`
    const smooth = 'cubic-bezier(.45, 0, .25, 1)'
    const timeline = (el: Element, frames: [number, Keyframe][]) =>
      el.animate(frames.map(([ms, frame]) => ({ offset: ms / END, easing: smooth, ...frame })), { duration: END, fill: 'both' })

    const run = [
      // Where the sheet is.
      timeline(move, [
        [0, { transform: at(start.x, start.y, 1) }],
        [1100, { transform: at(start.x, start.y + 4, 1), easing: 'cubic-bezier(.3, .6, .3, 1)' }],
        [1300, { transform: at(start.x, start.y + 26, 1) }],
        [1950, { transform: at(0, 0, fit) }],
        [STAMP_AT, { transform: at(0, 0, fit) }],
        [STAMP_AT + 90, { transform: at(0, 9, fit * .97) }],
        [STAMP_AT + 260, { transform: at(0, 0, fit) }],
        [2850, { transform: at(0, 0, fit) }],
        [3100, { transform: at(-6, 4, fit * .96, -4) }],
        [3350, { transform: at(7, -2, fit * .9, 6) }],
        [3600, { transform: at(-4, 2, fit * .84, -7) }],
        [3900, { transform: at(0, 0, .8, 0), easing: 'cubic-bezier(.3, 0, .4, 1)' }],
        [4200, { transform: at(toBin.x * .35, -110, .7, 140), easing: 'cubic-bezier(.4, 0, 1, .6)' }],
        [4650, { transform: at(toBin.x, toBin.y, .38, 420) }],
        [END, { transform: at(toBin.x, toBin.y + 18, .3, 470) }],
      ]),
      // The sheet itself: it hangs from its right corner while the tear runs across.
      timeline(paper, [
        [0, { clipPath: torn(0), transform: 'rotate(0deg)', opacity: 1 }],
        [150, { clipPath: torn(0), transform: 'rotate(0deg)', easing: 'linear' }],
        [360, { clipPath: torn(25), transform: 'rotate(-1.4deg)', easing: 'linear' }],
        [570, { clipPath: torn(50), transform: 'rotate(-3deg)', easing: 'linear' }],
        [780, { clipPath: torn(75), transform: 'rotate(-4.6deg)', easing: 'linear' }],
        [1050, { clipPath: torn(101), transform: 'rotate(-6deg)', easing: 'cubic-bezier(.3, 1.6, .5, 1)' }],
        [1500, { clipPath: torn(101), transform: 'rotate(0deg)' }],
        [2850, { clipPath: torn(101), transform: 'rotate(0deg)', filter: 'brightness(1)', opacity: 1 }],
        [3100, { clipPath: squeeze(.22, 1), filter: 'brightness(.97)' }],
        [3350, { clipPath: squeeze(.5, 2), filter: 'brightness(.94)' }],
        [3600, { clipPath: squeeze(.78, 3), filter: 'brightness(.9)', opacity: 1 }],
        [3850, { clipPath: squeeze(1, 4), filter: 'brightness(.9)', opacity: 0 }],
        [END, { clipPath: squeeze(1, 4), opacity: 0 }],
      ]),
      // The words bunch up with the paper.
      timeline(find('.rk-text'), [[0, { transform: 'none' }], [2850, { transform: 'none' }], [3350, { transform: 'scale(.75) rotate(3deg) skew(7deg)' }], [3850, { transform: 'scale(.4) rotate(-12deg) skew(-10deg)' }], [END, { transform: 'scale(.4)' }]]),
      timeline(find('.rk-creases'), [[0, { opacity: 0 }], [2800, { opacity: 0 }], [3300, { opacity: 1 }], [END, { opacity: 1 }]]),
      timeline(find('.rk-ball'), [
        [0, { opacity: 0, transform: 'scale(1.5) rotate(-30deg)' }],
        [3450, { opacity: 0, transform: 'scale(1.5) rotate(-30deg)' }],
        [3850, { opacity: 1, transform: 'scale(1) rotate(0deg)' }],
        [4600, { opacity: 1, transform: 'scale(1)' }],
        [4750, { opacity: 0, transform: 'scale(.6)' }],
        [END, { opacity: 0 }],
      ]),
      timeline(find('.rk-stub > i'), [[0, { clipPath: 'inset(0 100% 0 0)' }], [150, { clipPath: 'inset(0 100% 0 0)', easing: 'linear' }], [1050, { clipPath: 'inset(0 0% 0 0)' }], [END, { clipPath: 'inset(0 0% 0 0)' }]]),
      timeline(find('.rk-stub'), [[0, { opacity: 1 }], [1400, { opacity: 1 }], [1900, { opacity: 0 }], [END, { opacity: 0 }]]),
      timeline(bin, [
        [0, { opacity: 0, translate: '0px 40px' }],
        [3500, { opacity: 0, translate: '0px 40px' }],
        [3900, { opacity: 1, translate: '0px 0px' }],
        [4600, { opacity: 1, translate: '0px 0px', scale: '1' }],
        [4720, { scale: '1.18 .86' }],
        [4860, { scale: '.94 1.08' }],
        [5000, { opacity: 1, scale: '1' }],
        [END, { opacity: 0 }],
      ]),
      find('.rk-stamp').animate(
        [{ opacity: 0, transform: 'rotate(-14deg) scale(2.8)' }, { opacity: 1, transform: 'rotate(-14deg) scale(.92)', offset: .7 }, { opacity: .92, transform: 'rotate(-14deg) scale(1)' }],
        { delay: STAMP_AT - 250, duration: 360, easing: 'cubic-bezier(.5, 0, .7, 1)', fill: 'both' }),
    ]
    let live = true
    Promise.all(run.map((a) => a.finished)).then(() => live && done.current(), () => {})
    return () => { live = false; run.forEach((a) => a.cancel()) }
  }, [from])

  return (
    <dialog ref={stage} className="rk" aria-label="Saving your receipt" onClick={onDone} onCancel={(e) => { e.preventDefault(); onDone() }}>
      <div className="rk-stub" aria-hidden="true"><i /></div>
      <div className="rk-move">
        <div className="rk-paper">
          <div className="rk-text">
            <b className="rk-name">Slowdays</b>
            <small>{receipt.period}</small>
            {receipt.lines.slice(0, 6).map((l, i) => <p key={i}><span>{l.icon} {l.title}</span><b>{l.amount}</b></p>)}
            {receipt.lines.length > 6 && <small>and {receipt.lines.length - 6} more in the saved copy</small>}
            <p className="rk-total"><span>Total spent</span><b>{receipt.total}</b></p>
          </div>
          <span className="rk-stamp">Downloaded</span>
          <span className="rk-creases" />
        </div>
        <svg className="rk-ball" viewBox="0 0 100 100" aria-hidden="true">{FACETS.map(([points, fill]) => <polygon key={points} points={points} fill={fill} />)}</svg>
      </div>
      <svg className="rk-bin" viewBox="0 0 72 80" aria-hidden="true">
        <path d="M10 18h52l-6 54q-1 6-7 6H23q-6 0-7-6Z" fill="#8d99b8" />
        <path d="M24 30l2 36M36 30v36M48 30l-2 36" stroke="#5d6a8c" strokeWidth="3" strokeLinecap="round" />
        <rect x="5" y="10" width="62" height="10" rx="5" fill="#b9c3dc" />
      </svg>
    </dialog>
  )
}

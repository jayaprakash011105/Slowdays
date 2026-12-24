import { useLayoutEffect, useRef } from 'react'
import { Book } from '../lib/state'

const LEAVES = [0, 1, 2]

/**
 * The closed book comes forward from where it was tapped, its cover swings open and a few
 * pages flip past. The reading view then takes its place at the same size.
 */
export function BookOpening({ book, from, to, ink, art, onDone }: { book: Pick<Book, 'title' | 'author' | 'color'>; from: DOMRect; to?: DOMRect; ink: string; art: React.ReactNode; onDone: () => void }) {
  const stage = useRef<HTMLDialogElement>(null)
  const volume = useRef<HTMLDivElement>(null)
  const done = useRef(onDone)
  done.current = onDone

  useLayoutEffect(() => {
    const dialog = stage.current!
    const el = volume.current!
    if (!dialog.open) dialog.showModal()

    // The box the reading view will use; `to` is where an open book already lies on the page,
    // and without it the book opens in the middle of the screen.
    const narrow = window.innerWidth <= 700
    const wide = to?.width ?? Math.min(680, window.innerWidth * 0.94)
    const tall = to?.height ?? Math.min(470, window.innerHeight * 0.9)
    // The reading view centres in the page without its scrollbar, so this must too.
    const boxLeft = to?.left ?? (document.documentElement.clientWidth - wide) / 2
    const boxTop = to?.top ?? (window.innerHeight - tall) / 2
    // A phone shows both sides small, then grows the right-hand page to fill the box.
    const width = wide / 2
    const height = narrow ? Math.min(tall, width * 1.5) : tall
    const left = boxLeft + width
    const top = boxTop + (tall - height) / 2
    Object.assign(el.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` })

    const start = `translate(${from.left - left}px, ${from.top - top}px) scale(${from.width / width}, ${from.height / height})`
    const closed = `translate(${-width / 2}px, 0px) scale(1, 1)`
    // One continuous movement: each part starts before the one ahead of it has settled.
    const gentle = 'cubic-bezier(.45, .05, .25, 1)'
    const play = (part: Element, frames: Keyframe[], delay: number, duration: number, easing = gentle) =>
      part.animate(frames, { delay, duration, easing, fill: 'both' })
    const turned = [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-180deg)' }]
    const run = [
      play(el, [{ transform: start }, { transform: closed }], 0, 760, 'cubic-bezier(.33, .8, .25, 1)'),
      // It slides over while the cover opens, so the spread ends up centred. `translate` adds to the move above.
      play(el, [{ translate: '0px' }, { translate: `${width / 2}px` }], 560, 950),
      play(el.querySelector('.op-cover')!, turned, 560, 950),
    ]
    el.querySelectorAll('.op-leaf').forEach((leaf, i) => {
      run.push(play(leaf, turned, 900 + i * 160, 850))
      // The turned sheets settle into the left page, so nothing jumps when the reading view takes over.
      run.push(play(leaf, [{ opacity: 1 }, { opacity: 0 }], 1760, 400, 'ease-in-out'))
    })

    if (narrow) {
      // The slide above is still applied, so it is taken off the distance here.
      const full = `translate(${boxLeft - left - width / 2}px, ${boxTop - top}px) scale(${wide / width}, ${tall / height})`
      run.push(el.animate([{ transform: closed }, { transform: full }], { delay: 2350, duration: 650, easing: gentle, fill: 'forwards' }))
      run.push(play(el.querySelector('.op-back')!, [{ opacity: 1 }, { opacity: 0 }], 2350, 400, 'ease-in-out'))
    }

    let live = true
    Promise.all(run.map((a) => a.finished)).then(() => live && done.current(), () => {})
    return () => { live = false; run.forEach((a) => a.cancel()) }
  }, [from])

  return (
    <dialog ref={stage} className={to ? 'opening inline' : 'opening'} style={to && ({ '--bind': book.color } as React.CSSProperties)} aria-label={`Opening ${book.title}`} onClick={onDone} onCancel={(e) => { e.preventDefault(); onDone() }}>
      <div className="op-book" ref={volume}>
        <div className="op-under" />
        {LEAVES.map((i) => <div key={i} className="op-leaf" style={{ zIndex: LEAVES.length - i }} />)}
        <div className="op-cover">
          <div className="op-front" style={{ background: book.color, color: ink }}><b>{book.title}</b><small>{book.author}</small>{art}</div>
          <div className="op-back" />
        </div>
      </div>
    </dialog>
  )
}

import { live, Note } from './state'

/** A notebook's pages in the order its contents lists them: pinned ones first, then oldest to newest. */
export const pagesIn = (notes: Note[], book: string) =>
  live(notes).filter((n) => n.book === book).map((n, i) => ({ n, i }))
    .sort((a, b) => Number(!!b.n.pinned) - Number(!!a.n.pinned) || a.n.day.localeCompare(b.n.day) || a.i - b.i)
    .map((x) => x.n)

/** One line of a page. `done` is missing on plain writing, and says whether the box is ticked on a to-do. */
export type Line = { text: string; done?: boolean }

export const toLines = (body: string): Line[] => body.split('\n').map((row) => {
  const box = /^\[( |x)\] ?/.exec(row)
  return box ? { text: row.slice(box[0].length), done: box[1] === 'x' } : { text: row }
})

export const toBody = (lines: Line[]) => lines.map((l) => (l.done === undefined ? l.text : `[${l.done ? 'x' : ' '}] ${l.text}`)).join('\n')

/** The checkbox button: an empty line gains or loses its box; a written one gets a to-do line under it. */
export function addBox(lines: Line[], at: number): { lines: Line[]; at: number } {
  if (!lines[at].text) return { lines: lines.map((l, i) => (i !== at ? l : l.done === undefined ? { text: '', done: false } : { text: '' })), at }
  return { lines: [...lines.slice(0, at + 1), { text: '', done: false }, ...lines.slice(at + 1)], at: at + 1 }
}

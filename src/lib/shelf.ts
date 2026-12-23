/** Width of a closed spine and of one turned out. */
export const CLOSED = 40
export const OPEN = 140

/**
 * Which spine the pointer is on, worked out from where the books will be once settled.
 * Books still sliding cannot change the answer, so the hover does not flicker between them.
 * x is measured from the left edge of the first spine; open is the book turned out now, or -1.
 */
export function spineAt(x: number, open: number, count: number, gap: number): number {
  const pitch = CLOSED + gap
  const left = open * pitch
  if (open >= 0 && x >= left && x < left + OPEN + gap) return open
  const shifted = open >= 0 && x >= left + OPEN + gap ? x - (OPEN - CLOSED) : x
  const i = Math.floor(shifted / pitch)
  return x >= 0 && i < count ? i : -1
}

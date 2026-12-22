import { expect, test } from 'vitest'
import { ease, pageCurl } from './pageCurl'

test('a page starts flat on the right and lands flat on the left', () => {
  expect(pageCurl(0, 300).at(-1)!.x).toBeCloseTo(300)
  expect(pageCurl(1, 300).at(-1)!.x).toBeCloseTo(-300)
  expect(pageCurl(1, 300).at(-1)!.z).toBeCloseTo(0)
})

test('the free edge moves in small, even steps', () => {
  let last = pageCurl(ease(0), 300).at(-1)!
  for (let f = 1; f <= 60; f++) {
    const next = pageCurl(ease(f / 60), 300).at(-1)!
    expect(Math.hypot(next.x - last.x, next.z - last.z)).toBeLessThan(30)
    last = next
  }
})

/**
 * The side view of a turning page. t runs from 0 (flat on the right) to 1 (flat on the left).
 * The page is a bending strip hinged at x = 0: x is across the book, z is height above it.
 * The outer edge trails behind the hinge, most of all half way over.
 */
export function pageCurl(t: number, width: number, steps = 48) {
  const turned = Math.PI * t
  const bend = Math.sin(Math.PI * t) * 1.15
  const points = [{ x: 0, z: 0, angle: turned }]
  let x = 0
  let z = 0
  for (let i = 0; i < steps; i++) {
    const s = (i + 0.5) / steps
    const angle = Math.max(0, turned - bend * s * s)
    x += Math.cos(angle) * (width / steps)
    z += Math.sin(angle) * (width / steps)
    points.push({ x, z, angle })
  }
  return points
}

/** Slow to lift, quick over the top, slow to settle, with no pause on the way. */
export const ease = (p: number) => 0.5 - Math.cos(Math.PI * Math.min(1, Math.max(0, p))) / 2

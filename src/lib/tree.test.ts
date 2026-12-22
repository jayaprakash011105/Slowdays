import { expect, test } from 'vitest'
import { weekStart } from './dates'
import { FULL_TREE, stageFor, treeShape } from './tree'

test('the tree starts as a seedling that gains leaves with each task', () => {
  expect(treeShape(0)).toMatchObject({ seedling: true, pairs: 1 })
  expect(treeShape(20).pairs).toBeGreaterThan(treeShape(10).pairs)
})

test('the tree grows all week and is full at the target', () => {
  for (let xp = 40; xp < FULL_TREE; xp += 10) {
    const a = treeShape(xp)
    const b = treeShape(xp + 10)
    expect(b.leaves).toBeGreaterThan(a.leaves)
    expect(b.scale).toBeGreaterThanOrEqual(a.scale)
    expect(b.depth).toBeGreaterThanOrEqual(a.depth)
    expect(b.blossom).toBeGreaterThanOrEqual(a.blossom)
  }
  expect(treeShape(FULL_TREE).scale).toBe(1)
  expect(stageFor(FULL_TREE)).toBe('Full bloom')
})

test('a week starts on Monday', () => {
  expect(weekStart('2026-12-22')).toBe('2026-12-21')
  expect(weekStart('2026-12-27')).toBe('2026-12-21')
  expect(weekStart('2026-12-28')).toBe('2026-12-28')
})

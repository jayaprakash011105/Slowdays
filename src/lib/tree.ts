/** XP in one week (Monday to Sunday) that grows the tree fully. A perfect week of the starter habits is about 1,500. */
export const FULL_TREE = 1000

export const STAGES: [number, string][] = [[0, 'Sprout'], [150, 'Sapling'], [400, 'Young tree'], [700, 'Blooming tree'], [FULL_TREE, 'Full bloom']]

export const stageFor = (xp: number) => [...STAGES].reverse().find(([from]) => xp >= from)![1]

/** How big the tree is for this week's XP. Every finished task or habit adds something. */
export function treeShape(xp: number) {
  const seedling = xp < 40
  return {
    seedling,
    /** Pairs of leaves on the seedling stem. */
    pairs: seedling ? 1 + Math.floor(xp / 10) : 0,
    /** Levels of branching. */
    depth: xp < 150 ? 2 : xp < 400 ? 3 : 4,
    scale: 0.45 + 0.55 * Math.sqrt(Math.min(1, xp / FULL_TREE)),
    leaves: seedling ? 0 : 10 + Math.floor(Math.min(xp, FULL_TREE) / 2),
    /** Share of the leaves that are blossom: none on a young tree. */
    blossom: Math.min(0.55, Math.max(0, (xp - 200) / 1450)),
  }
}

// The potion bag's rules, as the game plays them (board.gd): a swipe slides every potion, equal
// neighbours fuse, and it keeps sliding the same way while anything else fuses. Each pass that fuses
// is one link of the chain, worth half as much again as the one before.
export const N = 4
export const DIRS = ['left', 'right', 'up', 'down']

// the four lines a swipe travels along, leading edge first
const lines = dir => Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, k) => {
  if (dir === 'left') return [i, k]
  if (dir === 'right') return [i, N - 1 - k]
  if (dir === 'up') return [k, i]
  return [N - 1 - k, i]
}))

// one pass: slide, and let each pair fuse once. A potion is {t: tier}; t 1 is worth 2, t 2 is worth 4.
function pass(grid, dir, top, mult) {
  const moved = [], merges = []
  for (const line of lines(dir)) {
    const pots = line.map(([r, c]) => grid[r][c]).filter(Boolean)
    for (const [r, c] of line) grid[r][c] = null
    for (let i = 0, j = 0; i < pots.length; j++) {
      const [r, c] = line[j]
      const keep = pots[i]
      const gone = pots[i + 1]?.t === keep.t && keep.t < top ? pots[i + 1] : null
      grid[r][c] = keep
      if (keep.r !== r || keep.c !== c) moved.push(keep)
      Object.assign(keep, { r, c })
      if (gone) {
        Object.assign(gone, { r, c })
        moved.push(gone)
        keep.t++
        merges.push({ keep, gone, tier: keep.t, points: Math.round(2 ** keep.t * mult) })
      }
      i += gone ? 2 : 1
    }
  }
  return { moved, merges }
}

// Every step of one swipe, with where each potion was after it. An empty list: the swipe did nothing.
export function swipe(grid, dir, top = 8) {
  const steps = []
  for (let chain = 0; chain < 64; chain++) {
    const { moved, merges } = pass(grid, dir, top, 1 + chain * .5)
    if (!moved.length && !merges.length) break
    steps.push({ chain: chain + (merges.length ? 1 : 0), moves: moved.map(p => ({ pot: p, r: p.r, c: p.c })), merges: merges.map(m => ({ ...m })) })
    if (!merges.length) break
  }
  return steps
}

export function canMove(grid, top = 8) {
  return grid.some((row, r) => row.some((p, c) => !p || [grid[r][c + 1], grid[r + 1]?.[c]].some(q => q === null || (q && q.t === p.t && p.t < top))))
}

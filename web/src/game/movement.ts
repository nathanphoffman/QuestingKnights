import type { BoardTileData } from '../api/types'

/**
 * Tile positions: 0 is the start tile, 1..tiles.length are the board tiles left to right.
 * Moving costs 1 for every space you go forward, plus the Move cost of the tile you land on.
 * So landing on a tile costing 5 three spaces ahead is 3 + 5 = 8, and the first tile of cost 1 is 1 + 1 = 2.
 * You can only move forward, and only onto a board tile. Returns null when a move is not allowed.
 */
export function moveCost(from: number, to: number, tiles: BoardTileData[]): number | null {
  if (to <= from || to < 1 || to > tiles.length) return null
  return to - from + tiles[to - 1].cost
}

/** For each board tile (index 0 is tile 1), whether `available` Move is enough to land on it from `from`. */
export function reachable(from: number, tiles: BoardTileData[], available: number): boolean[] {
  return tiles.map((_, i) => {
    const cost = moveCost(from, i + 1, tiles)
    return cost !== null && cost <= available
  })
}

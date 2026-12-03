import type { BoardTileData } from '../api/types'

/**
 * Tile positions: 0 is the start tile, 1..tiles.length are the board tiles left to right, and tiles.length + 1 is the end tile.
 * Moving costs 1 for every space you skip over, plus the Move cost of the tile you land on.
 * So landing on a tile costing 5 three spaces ahead costs 2 + 5 = 7, and a tile of cost 0 one space ahead costs nothing.
 * You can only move forward. Returns null when a paid move is not allowed (the end tile is not paid for, see `tileStates`).
 */
export function moveCost(from: number, target: number, tiles: BoardTileData[]): number | null {
  if (target <= from || target < 1 || target > tiles.length) return null

  return target - from - 1 + tiles[target - 1].cost
}

/**
 * What a tile offers a knight right now:
 * - 'pay': the cards played can pay for it (the knight takes the tile's resource and the token).
 * - 'free': a wander, with no cards. Any open tile ahead, but only the token is taken.
 * - 'none': it can't be landed on (behind, blocked by another knight, or too dear for the cards played).
 */
export type TileState = 'pay' | 'free' | 'none'

/** The three tile states, so the words are written once. */
export const TILE = { PAY: 'pay', FREE: 'free', NONE: 'none' } as const

export interface TileStates {
  /** One per board tile (index 0 is tile 1). */
  tiles: TileState[]
  /** The end tile is free from anywhere, whether or not cards are played. */
  end: TileState
}

/**
 * `occupied` holds the board positions other knights stand on (the start and end tiles can hold any number).
 * With no cards played every open tile ahead is a wander; with cards played only the tiles they can pay for are open.
 */
export function tileStates(from: number, tiles: BoardTileData[], available: number, cardsPlayed: boolean, occupied: ReadonlySet<number>): TileStates {
  return {
    tiles: tiles.map((_, index): TileState => {
      const position = index + 1

      if (position <= from || occupied.has(position)) return TILE.NONE

      if (!cardsPlayed) return TILE.FREE
      const cost = moveCost(from, position, tiles)

      return cost !== null && cost <= available ? TILE.PAY : TILE.NONE
    }),
    end: from <= tiles.length ? TILE.FREE : TILE.NONE,
  }
}

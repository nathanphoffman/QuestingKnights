import type { BoardTileData } from '../api/types'
import { moveCost, reachable } from './movement'

const biome = { key: 'plains', name: 'Plains', tier: 'easy', primary: 'celyddon', secondary: 'camelot' } as const
const tile = (cost: number): BoardTileData => ({ biome, content: 'primary', cost, token: null })
// Tiles 1..4 cost 1, 2, 5, 1
const tiles = [tile(1), tile(2), tile(5), tile(1)]

describe('moveCost', () => {
  it('is 1 for the space plus the cost of the tile: the first tile of cost 1 costs 2', () => {
    expect(moveCost(0, 1, tiles)).toBe(2)
  })

  it('counts every space moved: three spaces to a cost 5 tile is 8', () => {
    expect(moveCost(0, 3, tiles)).toBe(8)
  })

  it('counts from where the pawn is, not from the start', () => {
    expect(moveCost(2, 3, tiles)).toBe(6)
    expect(moveCost(1, 4, tiles)).toBe(4)
  })

  it('does not allow staying put, moving backward, or going off the board', () => {
    expect(moveCost(2, 2, tiles)).toBeNull()
    expect(moveCost(3, 1, tiles)).toBeNull()
    expect(moveCost(0, 0, tiles)).toBeNull()
    expect(moveCost(0, 5, tiles)).toBeNull()
  })
})

describe('reachable', () => {
  it('reaches nothing with no Move', () => {
    expect(reachable(0, tiles, 0)).toEqual([false, false, false, false])
  })

  it('reaches the tiles whose total cost fits in the Move available', () => {
    // costs from the start: 2, 4, 8, 5
    expect(reachable(0, tiles, 4)).toEqual([true, true, false, false])
    expect(reachable(0, tiles, 5)).toEqual([true, true, false, true])
    expect(reachable(0, tiles, 8)).toEqual([true, true, true, true])
  })

  it('never reaches the tiles behind the pawn', () => {
    expect(reachable(2, tiles, 99)).toEqual([false, false, true, true])
  })
})

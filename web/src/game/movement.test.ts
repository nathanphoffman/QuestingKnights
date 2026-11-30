import type { BoardTileData } from '../api/types'
import { moveCost, tileStates } from './movement'

const biome = { key: 'plains', name: 'Plains', tier: 'easy', primary: 'celyddon', secondary: 'camelot' } as const

const tile = (cost: number): BoardTileData => ({ biome, content: 'primary', cost, token: null })
// Tiles 1..4 cost 1, 2, 5, 1
const tiles = [tile(1), tile(2), tile(5), tile(1)]
const none = new Set<number>()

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

describe('tileStates with cards played', () => {
  it('pays for the tiles whose total cost fits in the Move available, and the rest are out of reach', () => {
    // costs from the start: 2, 4, 8, 5
    expect(tileStates(0, tiles, 4, true, none).tiles).toEqual(['pay', 'pay', 'none', 'none'])
    expect(tileStates(0, tiles, 5, true, none).tiles).toEqual(['pay', 'pay', 'none', 'pay'])
    expect(tileStates(0, tiles, 8, true, none).tiles).toEqual(['pay', 'pay', 'pay', 'pay'])
  })

  it('never reaches the tiles behind the pawn', () => {
    expect(tileStates(2, tiles, 99, true, none).tiles).toEqual(['none', 'none', 'pay', 'pay'])
  })

  it('cannot land on a tile another knight is standing on', () => {
    expect(tileStates(0, tiles, 99, true, new Set([2])).tiles).toEqual(['pay', 'none', 'pay', 'pay'])
  })
})

describe('tileStates with no cards played (a wander)', () => {
  it('offers every open tile ahead, however far', () => {
    expect(tileStates(0, tiles, 0, false, none).tiles).toEqual(['free', 'free', 'free', 'free'])
    expect(tileStates(1, tiles, 0, false, none).tiles).toEqual(['none', 'free', 'free', 'free'])
  })

  it('still cannot land on a tile that has a knight on it', () => {
    expect(tileStates(0, tiles, 0, false, new Set([3])).tiles).toEqual(['free', 'free', 'none', 'free'])
  })
})

describe('the end tile', () => {
  it('is free from anywhere, whether or not cards are played', () => {
    expect(tileStates(0, tiles, 0, false, none).end).toBe('free')
    expect(tileStates(0, tiles, 2, true, none).end).toBe('free')
    expect(tileStates(4, tiles, 0, false, none).end).toBe('free')
  })

  it('is not offered to a knight that is already there', () => {
    expect(tileStates(5, tiles, 0, false, none).end).toBe('none')
  })
})

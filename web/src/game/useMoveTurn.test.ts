import { act, renderHook } from '@testing-library/react'
import type { ActionCardData, BoardTileData } from '../api/types'
import { useMoveTurn, type MyTurn } from './useMoveTurn'

const biome = { key: 'plains', name: 'Plains', tier: 'easy', primary: 'celyddon', secondary: 'camelot' } as const

const tile = (cost: number): BoardTileData => ({ biome, content: 'primary', cost, token: null })
// Costs from the start: 1, 3, 7. The end tile is position 4.
const board = [tile(1), tile(2), tile(5)]
const END_POSITION = 4

const card = (slug: string, type: 'move' | 'attack', value: number): ActionCardData => ({
  id: 1, slug, name: slug, packet: 'tristan', variant: 'standard', effects: [{ type, value }],
  basicText: '', poweredText: '', canPlaySideways: true,
})

const hand = [card('road', 'move', 3), card('trail', 'move', 2), card('blade', 'attack', 4)]

const onMove = vi.fn()
const onEndTurn = vi.fn()
beforeEach(() => { onMove.mockClear(); onEndTurn.mockClear() })

interface Options { positions?: Record<string, number>; turn?: MyTurn | null; occupied?: number[] }

// It is arthur's move unless a test says otherwise.
const setup = ({ positions = {}, turn = { hero: 'arthur', phase: 'move' }, occupied = [] }: Options = {}) =>
  renderHook(() => useMoveTurn(hand, board, turn ?? undefined, positions, new Set(occupied), onMove, onEndTurn))

describe('paying for a move with cards', () => {
  it('lights up the tiles the Move played can pay for, in real time', () => {
    const { result } = setup()
    act(() => result.current.playCard('blade')) // Move 1: tile 1 costs 1
    expect(result.current.states.tiles).toEqual(['pay', 'none', 'none'])
    act(() => result.current.playCard('trail')) // Move 3 in all: tile 2 costs 3
    expect(result.current.states.tiles).toEqual(['pay', 'pay', 'none'])
    act(() => result.current.takeBack('trail'))
    expect(result.current.states.tiles).toEqual(['pay', 'none', 'none'])
  })

  it('counts a non-Move card as 1 Move', () => {
    const { result } = setup()
    act(() => result.current.playCard('blade'))
    expect(result.current.moveAvailable).toBe(1)
  })

  it('pays from where the server says the knight stands', () => {
    const { result } = setup({ positions: { arthur: 1 } })
    act(() => result.current.playCard('blade')) // 1 Move: tile 2 skips nothing and costs 2, too dear
    expect(result.current.states.tiles).toEqual(['none', 'none', 'none'])
    act(() => result.current.playCard('trail')) // 3 Move in all: now tile 2 is affordable
    expect(result.current.states.tiles).toEqual(['none', 'pay', 'none'])
  })

  it('only keeps a knight on a tile the Move played can pay for', () => {
    const { result } = setup()
    act(() => result.current.playCard('road')) // 3 Move
    let kept = true
    act(() => { kept = result.current.dropPawn('arthur', 3) }) // costs 7
    expect(kept).toBe(false)
    expect(result.current.pending).toBeNull()
    act(() => { kept = result.current.dropPawn('arthur', 1) }) // costs 1
    expect(kept).toBe(true)
    expect(result.current.placed).toEqual({ arthur: 1 })
    expect(result.current.pendingReady).toBe(true)
    expect(result.current.costOfPending).toBe(1)
  })

  it('puts a placed knight back when the cards in the bar change, since that could change what the move is', () => {
    const { result } = setup()
    act(() => result.current.playCard('road'))
    act(() => { result.current.dropPawn('arthur', 1) })
    act(() => result.current.playCard('trail'))
    expect(result.current.pending).toBeNull()
    act(() => { result.current.dropPawn('arthur', 2) })
    act(() => result.current.takeBack('trail'))
    expect(result.current.pending).toBeNull()
    expect(result.current.placed).toBeUndefined()
  })

  it('cannot land on a tile another knight is standing on', () => {
    const { result } = setup({ occupied: [1] })
    act(() => result.current.playCard('road'))
    let kept = true
    act(() => { kept = result.current.dropPawn('arthur', 1) })
    expect(kept).toBe(false)
    expect(result.current.states.tiles[0]).toBe('none')
  })
})

describe('locked by default', () => {
  it('offers nothing and lets no knight be moved until cards are played or Wander is chosen', () => {
    const { result } = setup()
    expect(result.current.unlocked).toBe(false)
    expect(result.current.states.tiles).toEqual(['none', 'none', 'none'])
    expect(result.current.states.end).toBe('none')
    let kept = true
    act(() => { kept = result.current.dropPawn('arthur', 1) })
    expect(kept).toBe(false)
  })

  it('unlocks when a card is played', () => {
    const { result } = setup()
    act(() => result.current.playCard('road'))
    expect(result.current.unlocked).toBe(true)
  })

  it('unlocks when Wander is chosen, and locks again when Wander is chosen again', () => {
    const { result } = setup()
    act(() => result.current.toggleWander())
    expect(result.current.unlocked).toBe(true)
    act(() => result.current.toggleWander())
    expect(result.current.unlocked).toBe(false)
  })
})

describe('wandering with no cards', () => {
  it('cannot be chosen once cards are in the bar, and playing a card ends it', () => {
    const { result } = setup()
    act(() => result.current.toggleWander())
    act(() => result.current.playCard('road'))
    expect(result.current.wandering).toBe(false)
    act(() => result.current.toggleWander())
    expect(result.current.wandering).toBe(false)
  })

  it('does nothing when it is not my move', () => {
    const { result } = setup({ turn: null })
    act(() => result.current.toggleWander())
    expect(result.current.wandering).toBe(false)
  })

  it('opens every free tile ahead, however far, for nothing', () => {
    const { result } = setup()
    act(() => result.current.toggleWander())
    expect(result.current.states.tiles).toEqual(['free', 'free', 'free'])
    let kept = false
    act(() => { kept = result.current.dropPawn('arthur', 3) })
    expect(kept).toBe(true)
    expect(result.current.costOfPending).toBe(0)
    expect(result.current.pendingReady).toBe(true)
  })

  it('still cannot land on an occupied tile', () => {
    const { result } = setup({ occupied: [2] })
    act(() => result.current.toggleWander())
    expect(result.current.states.tiles).toEqual(['free', 'none', 'free'])
  })

  it('puts a placed knight back when Wander is switched off', () => {
    const { result } = setup()
    act(() => result.current.toggleWander())
    act(() => { result.current.dropPawn('arthur', 2) })
    act(() => result.current.toggleWander())
    expect(result.current.pending).toBeNull()
  })

  it('sends the move with no cards', () => {
    const { result } = setup()
    act(() => result.current.toggleWander())
    act(() => { result.current.dropPawn('arthur', 2) })
    act(() => result.current.confirmMove())
    expect(onMove).toHaveBeenCalledWith('arthur', 2, [])
  })
})

describe('the end tile', () => {
  it('is a free move, so it is offered when wandering but not when paying with cards', () => {
    const { result } = setup()
    expect(result.current.states.end).toBe('none')
    act(() => result.current.toggleWander())
    expect(result.current.states.end).toBe('free')
    act(() => result.current.playCard('blade'))
    expect(result.current.states.end).toBe('none')
  })

  it('costs nothing and sends no cards', () => {
    const { result } = setup()
    act(() => result.current.toggleWander())
    let kept = false
    act(() => { kept = result.current.dropPawn('arthur', END_POSITION) })
    expect(kept).toBe(true)
    expect(result.current.costOfPending).toBe(0)
    act(() => result.current.confirmMove())
    expect(onMove).toHaveBeenCalledWith('arthur', END_POSITION, [])
  })
})

describe('whose turn it is', () => {
  it('only lets the knight furthest back be moved, not my other knight or anyone elses', () => {
    const { result } = setup()
    let kept = true
    act(() => { kept = result.current.dropPawn('merlin', 1) })
    expect(kept).toBe(false)
    act(() => { kept = result.current.dropPawn('someone-else', 1) })
    expect(kept).toBe(false)
  })

  it('offers nothing when it is someone elses turn', () => {
    const { result } = setup({ turn: null })
    act(() => result.current.toggleWander())
    act(() => result.current.playCard('road'))
    expect(result.current.states.tiles).toEqual(['none', 'none', 'none'])
    expect(result.current.states.end).toBe('none')
    let kept = true
    act(() => { kept = result.current.dropPawn('arthur', 1) })
    expect(kept).toBe(false)
  })
})

describe('confirming a move', () => {
  it('sends the move and the cards played, and leaves the bar alone until the server has accepted it', () => {
    const { result } = setup()
    act(() => result.current.playCard('road'))
    act(() => { result.current.dropPawn('arthur', 1) })
    act(() => result.current.confirmMove())
    expect(onMove).toHaveBeenCalledWith('arthur', 1, ['road'])
    expect(result.current.played).toHaveLength(1)
    expect(result.current.pending).not.toBeNull()
  })

  it('clears the bar and puts the knight down once the move is done', () => {
    const { result } = setup()
    act(() => result.current.playCard('road'))
    act(() => { result.current.dropPawn('arthur', 1) })
    act(() => result.current.clear())
    expect(result.current.played).toEqual([])
    expect(result.current.pending).toBeNull()
    expect(result.current.placed).toBeUndefined()
  })

  it('does nothing when confirming with no move placed', () => {
    const { result } = setup()
    act(() => result.current.playCard('road'))
    act(() => result.current.confirmMove())
    expect(onMove).not.toHaveBeenCalled()
  })
})

describe('the discard phase', () => {
  const discarding = { turn: { hero: 'arthur', phase: 'discard' } as MyTurn }

  it('offers no tiles to move to', () => {
    const { result } = setup(discarding)
    expect(result.current.phase).toBe('discard')
    expect(result.current.states.tiles).toEqual(['none', 'none', 'none'])
    expect(result.current.states.end).toBe('none')
  })

  it('puts the cards chosen in the bar as the ones to discard, and ending the turn sends them', () => {
    const { result } = setup(discarding)
    act(() => result.current.playCard('blade'))
    act(() => result.current.playCard('trail'))
    act(() => result.current.endTurn())
    expect(onEndTurn).toHaveBeenCalledWith(['blade', 'trail'])
  })

  it('lets you end the turn with nothing to discard', () => {
    const { result } = setup(discarding)
    act(() => result.current.endTurn())
    expect(onEndTurn).toHaveBeenCalledWith([])
  })

  it('lets a card be changed its mind about', () => {
    const { result } = setup(discarding)
    act(() => result.current.playCard('blade'))
    act(() => result.current.takeBack('blade'))
    act(() => result.current.endTurn())
    expect(onEndTurn).toHaveBeenCalledWith([])
  })
})

describe('the recover phase', () => {
  const heal = (slug: string, value: number): ActionCardData => ({ ...card(slug, 'move', 1), effects: [{ type: 'recover', value }], canPlaySideways: false })
  const recoverHand = [heal('draught', 2), heal('salve', 3), card('blade', 'attack', 4)]
  const onRecover = vi.fn()
  beforeEach(() => onRecover.mockClear())

  const setupRecover = () =>
    renderHook(() => useMoveTurn(recoverHand, board, { hero: 'arthur', phase: 'recover' }, {}, new Set(), onMove, onEndTurn, onRecover))

  it('only takes Recover cards, and adds up what they say', () => {
    const { result } = setupRecover()
    act(() => result.current.playCard('blade')) // not a Recover card
    expect(result.current.played).toHaveLength(0)
    act(() => result.current.playCard('draught'))
    act(() => result.current.playCard('salve'))
    expect(result.current.recoverPoints).toBe(5)
    expect(result.current.states.tiles).toEqual(['none', 'none', 'none'])
  })

  it('sends the cards with the way they were spent, or a skip with none', () => {
    const { result } = setupRecover()
    act(() => result.current.playCard('draught'))
    act(() => result.current.spendRecover('wounds'))
    expect(onRecover).toHaveBeenCalledWith('wounds', ['draught'])
    act(() => result.current.skipRecover())
    expect(onRecover).toHaveBeenCalledWith('skip', [])
  })
})

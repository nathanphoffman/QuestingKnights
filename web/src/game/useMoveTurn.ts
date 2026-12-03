import { useState } from 'react'
import type { ActionCardData, ActionType, BoardTileData } from '../api/types'
import type { PlayedCard } from '../components/PlayArea'
import { cardKey, withCardKeys } from './cardKey'
import { PHASE } from './constants'
import { playFor, sumOf } from './movePlay'
import { moveCost, TILE, tileStates, type TileState } from './movement'

/** My turn: which knight has it, and where it is. Undefined when it is someone else's turn. */
export interface MyTurn {
  hero: string
  phase: 'move' | 'block' | 'attack' | 'event' | 'town' | 'hire' | 'recover' | 'discard'
}

/**
 * My turn, in its two halves.
 *
 * Move phase: knights are locked until you choose how to move.
 * - Play cards: they add up to the Move available, and a tile is open if they can pay for it (1 per space skipped plus the tile's cost).
 * - Or choose Wander (only with no cards in the bar): any open tile ahead, or the end tile, is free, but only the token is taken.
 * A knight dropped on an open tile is only placed; Confirm sends the move to the server.
 * Changing the cards in the bar, or the wander choice, puts a placed knight back, since that could change what the move is.
 *
 * Recover phase: only Recover cards can go in the bar. Their values add up, and the player spends them to draw that many
 * cards or remove that many wounds (or skips). Only one of the two, once per turn.
 *
 * Discard phase: cards put in the bar are the ones to discard. Ending the turn sends them, and the server draws the hand back up.
 *
 * The cards in the bar and the placed knight live on this screen only until the server is told.
 */
export function useMoveTurn(
  hand: ActionCardData[] | undefined,
  board: BoardTileData[],
  myTurn: MyTurn | undefined,
  /** Where my knights stand, from the server: 0 is the start tile. */
  positions: Record<string, number>,
  /** The board positions every knight is standing on, mine and everyone else's. */
  occupied: ReadonlySet<number>,
  /** A move was confirmed: the hero, the tile and the cards played. The page sends it to the server. */
  onMove: (hero: string, tile: number, slugs: string[]) => void,
  /** The turn was ended with these cards to discard. The page sends it to the server. */
  onEndTurn: (slugs: string[]) => void,
  /** Recover was spent (or skipped) with these cards. The page sends it to the server. */
  onRecover: (mode: 'draw' | 'wounds' | 'skip', slugs: string[]) => void = () => {},
  /** The Block or Attack was confirmed with these cards (none is fine). */
  onFight: (phase: 'block' | 'attack', slugs: string[]) => void = () => {},
  /** My companions that haven't been used. They are played like cards, but only for what they do. */
  companions: ActionCardData[] = [],
  /** The symbol chosen to answer an event with. */
  eventSymbol: ActionType = 'command',
) {
  const [played, setPlayed] = useState<PlayedCard[]>([])
  const [pending, setPending] = useState<{ hero: string; to: number } | null>(null)
  const [wander, setWander] = useState(false)

  const phase = myTurn?.phase ?? PHASE.MOVE
  const endTile = board.length + 1
  const inHand = withCardKeys(hand ?? []).filter((handCard) => !played.some((playedCard) => cardKey(playedCard.card) === cardKey(handCard)))
  const barTotal = sumOf(played.map((playedCard) => playedCard.play.value))
  const recoverPoints = phase === PHASE.RECOVER ? barTotal : 0
  const moveAvailable = phase === PHASE.MOVE ? barTotal : 0
  const cardsPlayed = played.length > 0

  // Only the knight furthest back moves, and only on its owner's turn, in the move phase.
  // It stays locked until cards are played (a paid move) or Wander is chosen.
  const mover = myTurn?.phase === PHASE.MOVE ? myTurn.hero : undefined
  const wandering = wander && !cardsPlayed
  const unlocked = !!mover && (cardsPlayed || wandering)
  const closed = { tiles: board.map((): TileState => TILE.NONE), end: TILE.NONE as TileState }
  const open = mover && unlocked ? tileStates(positions[mover] ?? 0, board, moveAvailable, cardsPlayed, occupied) : closed
  // The end tile is a free move, so it is only offered when wandering, not when paying with cards.
  const states = { tiles: open.tiles, end: wandering ? open.end : (TILE.NONE as TileState) }

  const stateOf = (tile: number): TileState => (tile === endTile ? states.end : (states.tiles[tile - 1] ?? TILE.NONE))

  /** What the placed move costs in Move: nothing for a wander or the end tile. */
  const costOfPending = pending
    ? pending.to === endTile || !cardsPlayed ? 0 : moveCost(positions[pending.hero] ?? 0, pending.to, board)
    : null

  /** Choose, or stop choosing, to wander. Only possible with no cards in the bar. */
  const toggleWander = () => {
    if (cardsPlayed || !mover) return
    setPending(null)
    setWander((current) => !current)
  }

  const pendingReady = pending !== null && stateOf(pending.to) !== TILE.NONE

  const playCard = (key: string) => {
    const companion = companions.find((found) => found.slug === key && !played.some((playedCard) => playedCard.card.slug === key))
    const card = inHand.find((handCard) => cardKey(handCard) === key) ?? companion

    // A Town's Recover is free, so no cards go in the bar. A companion only counts for its own ability.
    if (!card || phase === PHASE.TOWN) return

    if (card.variant === 'companion' && !card.effects.some((effect) => effect.type === (phase === PHASE.HIRE ? 'command' : phase === PHASE.EVENT ? eventSymbol : phase))) return
    setPending(null)
    setWander(false)

    // In the recover phase only Recover cards count, for what they say. In the discard phase the cards are just the ones to discard.
    if (phase === PHASE.RECOVER && !card.effects.some((effect) => effect.type === 'recover')) return
    setPlayed((current) => [...current, { card, play: playFor(card, phase, eventSymbol) }])
  }

  const takeBack = (key: string) => {
    setPending(null)
    setPlayed((current) => current.filter((playedCard) => cardKey(playedCard.card) !== key))
  }

  /** One of my knights was dropped on a tile. Returns true (keep it there) only if that tile is open to it. */
  const dropPawn = (hero: string, tile: number) => {
    if (!mover || hero !== mover || stateOf(tile) === TILE.NONE) return false
    setPending({ hero, to: tile })

    return true
  }

  /** Send the placed move to be locked in. The page calls `clear` once the server has accepted it. */
  const confirmMove = () => {
    if (!pending || !pendingReady) return
    // The end tile doesn't use the cards, so none are sent.
    onMove(pending.hero, pending.to, pending.to === endTile ? [] : played.map((playedCard) => playedCard.card.slug))
  }

  /** Spend the Recover in the bar on drawing or removing wounds. */
  const spendRecover = (mode: 'draw' | 'wounds') => onRecover(mode, played.map((playedCard) => playedCard.card.slug))

  const skipRecover = () => onRecover('skip', [])

  const fight = () => {
    if (phase === PHASE.BLOCK || phase === PHASE.ATTACK) onFight(phase, played.map((playedCard) => playedCard.card.slug))
  }

  /** End the turn, discarding the cards in the bar. */
  const endTurn = () => onEndTurn(played.map((playedCard) => playedCard.card.slug))

  /** Empty the bar and put the placed knight down: the move or the turn is done. */
  const clear = () => {
    setPlayed([])
    setPending(null)
    setWander(false)
  }

  return {
    phase, inHand, played, pending, moveAvailable, costOfPending, pendingReady, states, unlocked,
    /** True while Wander is chosen. */
    wandering,
    /** Where the placed knight is shown, if there is one. Everyone else's position comes from the server. */
    placed: pending ? { [pending.hero]: pending.to } : undefined,
    recoverPoints,
    playCard, takeBack, dropPawn, toggleWander, confirmMove, spendRecover, skipRecover, endTurn, fight, clear,
    playedSlugs: played.map((playedCard) => playedCard.card.slug),
  }
}

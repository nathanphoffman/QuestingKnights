import { useState } from 'react'
import type { ActionCardData, BoardTileData } from '../api/types'
import type { PlayedCard } from '../components/PlayArea'
import { moveValue } from './movePlay'
import { moveCost, reachable } from './movement'

/**
 * Playing cards for Move and moving my knight with them. Only the knight furthest back moves (see `mover`).
 * The cards played add up to the Move available; a tile is reachable if that knight can land on it
 * for that much (1 per space plus the tile's cost).
 * A knight dropped on a reachable tile is only placed; Confirm sends the move to the server, which checks it,
 * discards the cards, gives the Loot on the tile and redraws. The cards in the bar and the placed knight live on this screen only.
 */
export function useMoveTurn(
  hand: ActionCardData[] | undefined,
  board: BoardTileData[],
  /** The knight of mine that moves next (the one furthest back), or undefined when it is someone else's turn. */
  mover: string | undefined,
  /** Where my knights stand, from the server: 0 is the start tile. */
  positions: Record<string, number>,
  /** Called when a move is confirmed, with the hero, the tile and the cards played. The page sends it to the server. */
  onConfirm: (hero: string, tile: number, slugs: string[]) => void,
) {
  const [played, setPlayed] = useState<PlayedCard[]>([])
  const [pending, setPending] = useState<{ hero: string; to: number } | null>(null)

  const inHand = (hand ?? []).filter((c) => !played.some((p) => p.card.slug === c.slug))
  const total = (cards: PlayedCard[]) => cards.reduce((sum, p) => sum + p.play.value, 0)
  const moveAvailable = total(played)

  const costOfPending = pending ? moveCost(positions[pending.hero] ?? 0, pending.to, board) : null
  const pendingReady = pending !== null && costOfPending !== null && costOfPending <= moveAvailable

  // Only the knight furthest back can move, and only on its owner's turn.
  const reach = mover ? reachable(positions[mover] ?? 0, board, moveAvailable) : board.map(() => false)

  const playCard = (slug: string) => {
    const card = inHand.find((c) => c.slug === slug)
    if (card) setPlayed((p) => [...p, { card, play: moveValue(card) }])
  }

  const takeBack = (slug: string) => {
    const remaining = played.filter((x) => x.card.slug !== slug)
    setPlayed(remaining)
    // Taking a card back can leave the placed move unaffordable: the knight goes back to where it was.
    if (pending) {
      const cost = moveCost(positions[pending.hero] ?? 0, pending.to, board)
      if (cost === null || cost > total(remaining)) setPending(null)
    }
  }

  /** One of my knights was dropped on a tile. Returns true (keep it there) only if the Move played can pay for it. */
  const dropPawn = (hero: string, tile: number) => {
    if (!mover || hero !== mover) return false
    const cost = moveCost(positions[hero] ?? 0, tile, board)
    if (cost === null || cost > moveAvailable) return false
    setPending({ hero, to: tile })
    return true
  }

  /** Send the placed move to be locked in. The page calls `clear` once the server has accepted it. */
  const confirmMove = () => {
    if (pending && pendingReady) onConfirm(pending.hero, pending.to, played.map((p) => p.card.slug))
  }

  /** Empty the Move bar and put the placed knight down: the move is done. */
  const clear = () => {
    setPlayed([])
    setPending(null)
  }

  return {
    inHand, played, pending, moveAvailable, costOfPending, pendingReady, reach,
    /** Where the placed knight is shown, if there is one. Everyone else's position comes from the server. */
    placed: pending ? { [pending.hero]: pending.to } : undefined,
    playCard, takeBack, dropPawn, confirmMove, clear,
  }
}

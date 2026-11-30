import type { ActionCardData } from '../api/types'

export interface MovePlay {
  /** How much Move the card adds. */
  value: number
  /** True when it was a non-Move card played sideways (always worth 1). */
  sideways: boolean
}

/**
 * What a card is worth when played for Move, ignoring the powered side.
 * A card with a Move effect counts what it says. Every other card, whatever it is (Recover and Wounds too),
 * can be played sideways and counts as 1.
 */
export function moveValue(card: ActionCardData): MovePlay {
  const move = card.effects.find((e) => e.type === 'move')

  return move ? { value: move.value, sideways: false } : { value: 1, sideways: true }
}

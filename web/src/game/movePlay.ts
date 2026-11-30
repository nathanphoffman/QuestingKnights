import type { ActionCardData } from '../api/types'
import { PHASE } from './constants'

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
  const move = card.effects.find((effect) => effect.type === 'move')

  return move ? { value: move.value, sideways: false } : { value: 1, sideways: true }
}

/** Adds up a list of numbers. */
export function sumOf(values: number[]): number {
  let total = 0

  for (const value of values) total += value

  return total
}

/** What a card in the bar is worth in a phase: Move for the move, its Recover for recovering, and just 1 to discard it. */
export function playFor(card: ActionCardData, phase: string): MovePlay {
  if (phase === PHASE.DISCARD) return { value: 1, sideways: false }

  if (phase === PHASE.RECOVER) return { value: sumOf(card.effects.filter((effect) => effect.type === 'recover').map((effect) => effect.value)), sideways: false }

  return moveValue(card)
}

import type { ActionCardData, ActionType, ElementType, StatModifier } from '../api/types'
import { PHASE } from './constants'

export interface MovePlay {
  /** How much Move the card adds. */
  value: number
  /** True when it was a non-Move card played sideways (always worth 1). */
  sideways: boolean
  /** Set when the card is played to Block or Attack. */
  element?: ElementType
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
export function playFor(card: ActionCardData, phase: string, symbol: ActionType = 'command'): MovePlay {
  if (phase === PHASE.DISCARD) return { value: 1, sideways: false }

  if (phase === PHASE.RECOVER) return { value: sumOf(card.effects.filter((effect) => effect.type === 'recover').map((effect) => effect.value)), sideways: false }

  if (phase === PHASE.BLOCK || phase === PHASE.ATTACK) return fightValue(card, phase)

  if (phase === PHASE.HIRE || phase === PHASE.EVENT) {
    const wanted = phase === PHASE.HIRE ? 'command' : symbol
    const found = card.effects.find((effect) => effect.type === wanted)

    return found ? { value: found.value, sideways: false } : { value: 1, sideways: true }
  }

  return moveValue(card)
}

/** A card with that effect counts what it says; any other card is played sideways for 1 Physical. */
function fightValue(card: ActionCardData, type: 'block' | 'attack'): MovePlay {
  const effect = card.effects.find((found) => found.type === type)

  return effect ? { value: effect.value, sideways: false, element: effect.element ?? 'physical' } : { value: 1, sideways: true, element: 'physical' }
}

/** The total against a monster, as the server works it out: add up each element, apply its ×2 or ÷2 (halves round down), then sum. */
export function fightTotal(plays: MovePlay[], mods: StatModifier[]): number {
  const elements: ElementType[] = ['physical', 'fire', 'ice']

  return sumOf(elements.map((element) => {
    const points = sumOf(plays.filter((play) => (play.element ?? 'physical') === element).map((play) => play.value))
    const modifier = mods.find((found) => found.type === element)?.value ?? 1

    return modifier < 0 ? Math.floor(points / -modifier) : points * modifier
  }))
}

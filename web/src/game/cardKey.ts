import type { ActionCardData } from '../api/types'

/** What one copy of a card goes by on screen. */
export const cardKey = (card: ActionCardData) => card.key ?? card.slug

/** Gives the second and later copies of a card (e.g. wounds) their own key. */
export function withCardKeys(cards: ActionCardData[]): ActionCardData[] {
  const seen = new Map<string, number>()

  return cards.map((card) => {
    const copy = (seen.get(card.slug) ?? 0) + 1
    seen.set(card.slug, copy)

    return copy === 1 ? card : { ...card, key: `${card.slug}#${copy}` }
  })
}

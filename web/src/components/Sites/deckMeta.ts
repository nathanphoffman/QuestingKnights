/** The foe decks, plus the Companions you hire. */
export type DeckKind = 'citizens' | 'hollows' | 'beasts' | 'companions'

export const DECK_NAME: Record<DeckKind, string> = { citizens: 'Citizens', hollows: 'Hollows', beasts: 'Beasts', companions: 'Companions' }

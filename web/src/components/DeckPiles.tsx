import type { ActionCardData } from '../api/types'
import ActionCard from './ActionCard/ActionCard'
import './deckPiles.css'

/** Your draw pile (face down, how many are left) and your discard pile (the last card used on top). */
export default function DeckPiles({ drawCount, discard }: { drawCount: number; discard: ActionCardData[] }) {
  const topCard = discard[discard.length - 1]

  return (
    <section className="piles" aria-label="Your deck and discard pile">
      <div className="pile" title={`${drawCount} cards left to draw`} aria-label={`Draw pile: ${drawCount} cards`}>
        <div className={`pile-slot pile-back${drawCount === 0 ? ' empty' : ''}`} aria-hidden="true" />
        <span className="pile-label">Deck <b>{drawCount}</b></span>
      </div>
      <div
        className="pile"
        title={discard.length ? `Discarded: ${discard.map((card) => card.name).join(', ')}` : 'Nothing discarded yet'}
        aria-label={`Discard pile: ${discard.length} cards`}
      >
        <div className={`pile-slot${topCard ? '' : ' empty'}`} aria-hidden="true">
          {topCard && <span className="pile-face"><ActionCard card={topCard} /></span>}
        </div>
        <span className="pile-label">Discard <b>{discard.length}</b></span>
      </div>
    </section>
  )
}

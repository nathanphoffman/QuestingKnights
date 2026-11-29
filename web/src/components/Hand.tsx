import type { MonsterCardData } from '../api/types'
import MonsterCard from './MonsterCard/MonsterCard'
import './hand.css'

/** A fanned hand of cards. Hover (or Tab to) a card to lift it and read it at full size. */
export default function Hand({ cards }: { cards: MonsterCardData[] }) {
  const middle = (cards.length - 1) / 2
  return (
    <div className="hand" aria-label="Your hand">
      {cards.map((card, i) => {
        const offset = i - middle
        return (
          <div
            key={i}
            className="hand-slot"
            tabIndex={0}
            style={
              {
                '--rot': `${offset * 3.5}deg`,
                '--drop': `${offset * offset * 3}px`,
              } as React.CSSProperties
            }
          >
            <MonsterCard card={card} />
          </div>
        )
      })}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ActionCardData } from '../api/types'
import { cardKey } from '../game/cardKey'
import ActionCard from './ActionCard/ActionCard'

const CARD_W = 300
const CARD_H = 420
const SPREAD_GAP = 24
const SPREAD_PADDING = 32
const MAX_ROWS = 4 // a spread never needs more rows than this

/** Picks the number of rows that lets the cards be as large as possible, and returns that scale. */
function bestLayout(count: number, width: number, height: number) {
  let best = { rows: 1, scale: 0 }

  for (let rows = 1; rows <= Math.min(count, MAX_ROWS); rows++) {
    const cols = Math.ceil(count / rows)
    const scale = Math.min(
      (width - SPREAD_PADDING * 2 - SPREAD_GAP * (cols - 1)) / (cols * CARD_W),
      (height - SPREAD_PADDING * 2 - SPREAD_GAP * (rows - 1)) / (rows * CARD_H),
    )

    if (scale > best.scale) best = { rows, scale }
  }

  return best
}

/** Full-screen view of the whole hand at the largest size that fits. Shown while Shift is held. */
export default function SpreadView({ cards }: { cards: ActionCardData[] }) {
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight })
  useEffect(() => {
    const onResize = () => setSize({ width: window.innerWidth, height: window.innerHeight })
    window.addEventListener('resize', onResize)

    return () => window.removeEventListener('resize', onResize)
  }, [])

  const { rows, scale } = bestLayout(cards.length, size.width, size.height)
  const cols = Math.ceil(cards.length / rows)

  return createPortal(
    <div className="hand-spread" aria-hidden="true">
      <div className="hand-spread-grid" style={{ gridTemplateColumns: `repeat(${cols}, ${CARD_W * scale}px)`, gap: SPREAD_GAP }}>
        {cards.map((card) => (
          <div key={cardKey(card)} style={{ width: CARD_W * scale, height: CARD_H * scale }}>
            <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}>
              <ActionCard card={card} />
            </div>
          </div>
        ))}

      </div>
    </div>,
    document.body,
  )
}

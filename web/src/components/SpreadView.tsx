import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ActionCardData } from '../api/types'
import ActionCard from './ActionCard/ActionCard'

const CARD_W = 300
const CARD_H = 420
const GAP = 24
const PAD = 32

/** Picks the number of rows that lets the cards be as large as possible, and returns that scale. */
function bestLayout(count: number, width: number, height: number) {
  let best = { rows: 1, scale: 0 }

  for (let rows = 1; rows <= Math.min(count, 4); rows++) {
    const cols = Math.ceil(count / rows)
    const scale = Math.min(
      (width - PAD * 2 - GAP * (cols - 1)) / (cols * CARD_W),
      (height - PAD * 2 - GAP * (rows - 1)) / (rows * CARD_H),
    )

    if (scale > best.scale) best = { rows, scale }
  }

  return best
}

/** Full-screen view of the whole hand at the largest size that fits. Shown while Shift is held. */
export default function SpreadView({ cards }: { cards: ActionCardData[] }) {
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight })
  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', onResize)

    return () => window.removeEventListener('resize', onResize)
  }, [])

  const { rows, scale } = bestLayout(cards.length, size.w, size.h)
  const cols = Math.ceil(cards.length / rows)

  return createPortal(
    <div className="hand-spread" aria-hidden="true">
      <div className="hand-spread-grid" style={{ gridTemplateColumns: `repeat(${cols}, ${CARD_W * scale}px)`, gap: GAP }}>
        {cards.map((card) => (
          <div key={card.slug} style={{ width: CARD_W * scale, height: CARD_H * scale }}>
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

import { useEffect, useState, type CSSProperties, type PointerEvent, type RefObject } from 'react'
import type { ActionCardData } from '../api/types'
import ActionCard from './ActionCard/ActionCard'
import SpreadView from './SpreadView'
import './hand.css'

const SLOT_W = 112 // horizontal space each card takes in the fan
const LIFT_LIMIT = -160 // drag the card higher than this and it is "off the hand" (it returns to where it was)
const DRAG_THRESHOLD = 4 // px of movement before a press counts as a drag
const DROP_MARGIN = 80 // px below the drop zone (and anywhere above it) that still counts as dropping on it

interface Drag {
  slug: string
  originIndex: number
  startX: number
  startY: number
  dx: number
  dy: number
  active: boolean
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

/**
 * A fanned hand. Hover or Tab to a card to read it; press and drag to pick it up.
 * Drop it back in the hand to re-order. Drag it up to the drop zone (the play bar) to play it, or press Enter on it.
 * The zone is forgiving: letting go a little below it, or anywhere above it, still counts.
 * Without a drop zone, dragging it high above the hand plays it; without `onPlay` it just returns to where it was.
 */
export default function Hand({ cards, onPlay, dropZone }: { cards: ActionCardData[]; onPlay?: (slug: string) => void; dropZone?: RefObject<HTMLElement | null> }) {
  const [savedOrder, setSavedOrder] = useState<string[]>(() => cards.map((c) => c.slug))
  const [drag, setDrag] = useState<Drag | null>(null)
  // Holding Shift shows the whole hand full-screen until it is released.
  const [shiftHeld, setShiftHeld] = useState(false)
  useEffect(() => {
    const down = (e: KeyboardEvent) => e.key === 'Shift' && setShiftHeld(true)

    const up = (e: KeyboardEvent) => e.key === 'Shift' && setShiftHeld(false)

    const release = () => setShiftHeld(false) // e.g. Shift released while another window had focus
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', release)

    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', release)
    }
  }, [])

  // A card that was just dragged and dropped stays tucked in the hand until the pointer leaves it.
  const [settled, setSettled] = useState<string | null>(null)

  // Keep the saved order, but drop cards that left the hand and append new ones.
  const known = new Set(cards.map((c) => c.slug))
  const order = [...savedOrder.filter((s) => known.has(s)), ...cards.map((c) => c.slug).filter((s) => !savedOrder.includes(s))]
  const count = order.length
  const middle = (count - 1) / 2

  // Where each card sits right now, including the gap held open for the dragged card.
  let slots = order

  if (drag?.active) {
    const target = drag.dy > LIFT_LIMIT ? clamp(Math.round(drag.originIndex + drag.dx / SLOT_W), 0, count - 1) : drag.originIndex
    slots = order.filter((s) => s !== drag.slug)
    slots.splice(target, 0, drag.slug)
  }

  const onDown = (e: PointerEvent<HTMLDivElement>, slug: string) => {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setSettled(null)
    setDrag({ slug, originIndex: order.indexOf(slug), startX: e.clientX, startY: e.clientY, dx: 0, dy: 0, active: false })
  }

  /** True when the pointer is over the drop zone, or close enough below it to snap to it. */
  const overDropZone = (clientY: number) => {
    const box = dropZone?.current?.getBoundingClientRect()

    return !!box && clientY <= box.bottom + DROP_MARGIN
  }

  const lightZone = (on: boolean) => dropZone?.current?.classList.toggle('drop-ready', on)

  const onMove = (e: PointerEvent<HTMLDivElement>, slug: string) => {
    if (!drag || drag.slug !== slug) return
    const dx = e.clientX - drag.startX
    const dy = e.clientY - drag.startY
    lightZone(!!onPlay && Math.hypot(dx, dy) > DRAG_THRESHOLD && overDropZone(e.clientY))
    setDrag({ ...drag, dx, dy, active: drag.active || Math.hypot(dx, dy) > DRAG_THRESHOLD })
  }

  const onUp = (e: PointerEvent<HTMLDivElement>, slug: string) => {
    if (!drag || drag.slug !== slug) return
    lightZone(false)
    const playIt = dropZone?.current ? overDropZone(e.clientY) : drag.dy <= LIFT_LIMIT

    if (drag.active && onPlay && playIt) {
      setDrag(null)
      e.currentTarget.blur()
      onPlay(slug)

      return
    }

    if (drag.active) {
      setSavedOrder(slots)
      setSettled(slug)
      // The press focused the card, which would keep it lifted. A plain click keeps that; a drag drops it back.
      e.currentTarget.blur()
    }

    setDrag(null)
  }

  return (
    <div className="hand" aria-label="Your hand">
      {shiftHeld && <SpreadView cards={order.map((slug) => cards.find((c) => c.slug === slug)!)} />}
      <div className="hand-row" style={{ width: count * SLOT_W }}>
        {cards.map((card) => {
          const slotIndex = slots.indexOf(card.slug)
          const isDragging = !!drag?.active && drag.slug === card.slug
          const offset = slotIndex - middle
          // The dragged card keeps its starting spot and follows the pointer; the others slide to their slots.
          const x = (isDragging ? drag.originIndex : slotIndex) * SLOT_W
          const style = {
            '--x': `${x}px`,
            '--dx': isDragging ? `${drag.dx}px` : '0px',
            '--dy': isDragging ? `${drag.dy}px` : '0px',
            '--rot': `${offset * 3.5}deg`,
            '--drop': `${offset * offset * 3}px`,
            '--z': slotIndex,
            zIndex: isDragging ? 100 : slotIndex,
          } as CSSProperties

          return (
            <div
              key={card.slug}
              className={`hand-card${isDragging ? ' is-dragging' : ''}${settled === card.slug ? ' is-settled' : ''}`}
              style={style}
              tabIndex={0}
              onPointerDown={(e) => onDown(e, card.slug)}
              onPointerMove={(e) => onMove(e, card.slug)}
              onPointerUp={(e) => onUp(e, card.slug)}
              onPointerLeave={() => setSettled((s) => (s === card.slug ? null : s))}
              onPointerCancel={() => {
                lightZone(false)
                setDrag(null)
              }}

              onDragStart={(e) => e.preventDefault()}
              onKeyDown={(e) => {
                if (onPlay && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault()
                  onPlay(card.slug)
                }
              }}

            >
              <ActionCard card={card} />
            </div>
          )
        })}

      </div>
    </div>
  )
}

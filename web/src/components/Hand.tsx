import { useEffect, useState, type CSSProperties, type PointerEvent, type RefObject } from 'react'
import type { ActionCardData } from '../api/types'
import { cardKey } from '../game/cardKey'
import ActionCard from './ActionCard/ActionCard'
import SpreadView from './SpreadView'
import './hand.css'

const SLOT_W = 112 // horizontal space each card takes in the fan (on a narrow screen the cards squeeze closer)
const CARD_BOX_W = 112 // width of one card's box
const PHONE_WIDTH = 700 // below this many px the hand is drawn smaller
const PHONE_CARD_W = 108 // how wide a card looks on a phone
const DESKTOP_CARD_W = 138
const MIN_SLOT_W = 40
const SCREEN_MARGIN = 16
const LIFT_LIMIT = -160 // drag the card higher than this and it is "off the hand" (it returns to where it was)
const DRAG_THRESHOLD = 4 // px of movement before a press counts as a drag
const ROTATION_PER_SLOT = 3.5 // degrees each card in the fan turns from its neighbour
const DROP_PER_SLOT = 3 // px each card sinks (squared) the further it is from the middle
const DRAGGING_Z_INDEX = 100
const DROP_MARGIN = 80 // px below the drop zone (and anywhere above it) that still counts as dropping on it

interface Drag {
  slug: string
  originIndex: number
  startX: number
  startY: number
  deltaX: number
  deltaY: number
  active: boolean
}

const clamp = (value: number, lowest: number, highest: number) => Math.min(highest, Math.max(lowest, value))

/** How far apart the cards sit: the usual gap, squeezed so the whole fan fits across a narrow screen. */
function useSlotWidth(count: number) {
  const [screenWidth, setScreenWidth] = useState(window.innerWidth)
  useEffect(() => {
    const onResize = () => setScreenWidth(window.innerWidth)
    window.addEventListener('resize', onResize)

    return () => window.removeEventListener('resize', onResize)
  }, [])

  const cardWidth = screenWidth <= PHONE_WIDTH ? PHONE_CARD_W : DESKTOP_CARD_W
  const fits = Math.floor((screenWidth - SCREEN_MARGIN - cardWidth) / Math.max(count - 1, 1))

  return clamp(fits, MIN_SLOT_W, SLOT_W)
}

/**
 * A fanned hand. Hover or Tab to a card to read it; press and drag to pick it up.
 * Drop it back in the hand to re-order. Drag it up to the drop zone (the play bar) to play it, or press Enter on it.
 * The zone is forgiving: letting go a little below it, or anywhere above it, still counts.
 * Without a drop zone, dragging it high above the hand plays it; without `onPlay` it just returns to where it was.
 */
export default function Hand({ cards, onPlay, dropZone }: { cards: ActionCardData[]; onPlay?: (slug: string) => void; dropZone?: RefObject<HTMLElement | null> }) {
  const [savedOrder, setSavedOrder] = useState<string[]>(() => cards.map(cardKey))
  const [drag, setDrag] = useState<Drag | null>(null)
  // Holding Shift shows the whole hand full-screen until it is released.
  const [shiftHeld, setShiftHeld] = useState(false)
  useEffect(() => {
    const down = (pointerEvent: KeyboardEvent) => pointerEvent.key === 'Shift' && setShiftHeld(true)

    const onKeyUp = (pointerEvent: KeyboardEvent) => pointerEvent.key === 'Shift' && setShiftHeld(false)

    const release = () => setShiftHeld(false) // e.g. Shift released while another window had focus
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', release)

    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', release)
    }
  }, [])

  // A card that was just dragged and dropped stays tucked in the hand until the pointer leaves it.
  const [settled, setSettled] = useState<string | null>(null)

  // Keep the saved order, but drop cards that left the hand and append new ones.
  const known = new Set(cards.map(cardKey))
  const order = [...savedOrder.filter((slug) => known.has(slug)), ...cards.map(cardKey).filter((slug) => !savedOrder.includes(slug))]
  const count = order.length
  const slotWidth = useSlotWidth(count)
  const middle = (count - 1) / 2

  // Where each card sits right now, including the gap held open for the dragged card.
  let slots = order

  if (drag?.active) {
    const target = drag.deltaY > LIFT_LIMIT ? clamp(Math.round(drag.originIndex + drag.deltaX / slotWidth), 0, count - 1) : drag.originIndex
    slots = order.filter((cardSlug) => cardSlug !== drag.slug)
    slots.splice(target, 0, drag.slug)
  }

  const onDown = (pointerEvent: PointerEvent<HTMLDivElement>, slug: string) => {
    if (pointerEvent.button !== 0) return
    pointerEvent.currentTarget.setPointerCapture?.(pointerEvent.pointerId)
    setSettled(null)
    setDrag({ slug, originIndex: order.indexOf(slug), startX: pointerEvent.clientX, startY: pointerEvent.clientY, deltaX: 0, deltaY: 0, active: false })
  }

  /** True when the pointer is over the drop zone, or close enough below it to snap to it. */
  const overDropZone = (clientY: number) => {
    const bounds = dropZone?.current?.getBoundingClientRect()

    return !!bounds && clientY <= bounds.bottom + DROP_MARGIN
  }

  const lightZone = (lightOn: boolean) => dropZone?.current?.classList.toggle('drop-ready', lightOn)

  const onMove = (pointerEvent: PointerEvent<HTMLDivElement>, slug: string) => {
    if (!drag || drag.slug !== slug) return
    const deltaX = pointerEvent.clientX - drag.startX
    const deltaY = pointerEvent.clientY - drag.startY
    lightZone(!!onPlay && Math.hypot(deltaX, deltaY) > DRAG_THRESHOLD && overDropZone(pointerEvent.clientY))
    setDrag({ ...drag, deltaX, deltaY, active: drag.active || Math.hypot(deltaX, deltaY) > DRAG_THRESHOLD })
  }

  const onUp = (pointerEvent: PointerEvent<HTMLDivElement>, slug: string) => {
    if (!drag || drag.slug !== slug) return
    lightZone(false)

    // On a touch screen a plain tap plays the card, since dragging up to the play bar is awkward on a small screen.
    if (!drag.active && pointerEvent.pointerType === 'touch' && onPlay) {
      setDrag(null)
      onPlay(slug)

      return
    }

    const playIt = dropZone?.current ? overDropZone(pointerEvent.clientY) : drag.deltaY <= LIFT_LIMIT

    if (drag.active && onPlay && playIt) {
      setDrag(null)
      pointerEvent.currentTarget.blur()
      onPlay(slug)

      return
    }

    if (drag.active) {
      setSavedOrder(slots)
      setSettled(slug)
      // The press focused the card, which would keep it lifted. A plain click keeps that; a drag drops it back.
      pointerEvent.currentTarget.blur()
    }

    setDrag(null)
  }

  return (
    <div className="hand" aria-label="Your hand">
      {shiftHeld && <SpreadView cards={order.map((slug) => cards.find((card) => cardKey(card) === slug)!)} />}
      <div className="hand-row" style={{ width: Math.max(count - 1, 0) * slotWidth + CARD_BOX_W }}>
        {cards.map((card) => {
          const slotIndex = slots.indexOf(cardKey(card))
          const isDragging = !!drag?.active && drag.slug === cardKey(card)
          const offset = slotIndex - middle
          // The dragged card keeps its starting spot and follows the pointer; the others slide to their slots.
          const left = (isDragging ? drag.originIndex : slotIndex) * slotWidth
          const style = {
            '--x': `${left}px`,
            '--dx': isDragging ? `${drag.deltaX}px` : '0px',
            '--dy': isDragging ? `${drag.deltaY}px` : '0px',
            '--rot': `${offset * ROTATION_PER_SLOT}deg`,
            '--drop': `${offset * offset * DROP_PER_SLOT}px`,
            '--z': slotIndex,
            zIndex: isDragging ? DRAGGING_Z_INDEX : slotIndex,
          } as CSSProperties

          return (
            <div
              key={cardKey(card)}
              className={['hand-card', isDragging && 'is-dragging', settled === cardKey(card) && 'is-settled'].filter(Boolean).join(' ')}
              style={style}
              tabIndex={0}
              onPointerDown={(pointerEvent) => onDown(pointerEvent, cardKey(card))}
              onPointerMove={(pointerEvent) => onMove(pointerEvent, cardKey(card))}
              onPointerUp={(pointerEvent) => onUp(pointerEvent, cardKey(card))}
              onPointerLeave={() => setSettled((cardSlug) => (cardSlug === cardKey(card) ? null : cardSlug))}
              onPointerCancel={() => {
                lightZone(false)
                setDrag(null)
              }}

              onDragStart={(pointerEvent) => pointerEvent.preventDefault()}
              onKeyDown={(pointerEvent) => {
                if (onPlay && (pointerEvent.key === 'Enter' || pointerEvent.key === ' ')) {
                  pointerEvent.preventDefault()
                  onPlay(cardKey(card))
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

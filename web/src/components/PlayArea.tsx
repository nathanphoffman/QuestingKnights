import { useEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import type { ActionCardData } from '../api/types'
import { cardKey } from '../game/cardKey'
import { PHASE } from '../game/constants'
import { sumOf, type MovePlay } from '../game/movePlay'
import ActionCard from './ActionCard/ActionCard'
import './playArea.css'

export interface PlayedCard {
  card: ActionCardData
  play: MovePlay
}

interface Props {
  played: PlayedCard[]
  /** Lets the hand find the bar so it can snap cards to it. */
  areaRef?: RefObject<HTMLElement | null>
  onTakeBack: (slug: string) => void
  /** True when there is a move placed that the Move played can pay for. */
  confirmEnabled: boolean
  /** 'move': the cards pay for a move. 'recover': Recover cards to draw or heal with. 'discard': the cards are the ones to throw away before the turn ends. */
  mode?: Mode
  /** Recover only: spend the Recover played on drawing that many cards. */
  onDraw?: () => void
  /** Recover only: spend the Recover played on removing that many wounds. */
  onRemoveWounds?: () => void
  /** Recover only: false greys out Remove wounds, because there are no wounds in the hand or the discard pile. */
  canRemoveWounds?: boolean
  /** Recover only: move on without recovering. */
  onSkip?: () => void
  /** Recover only: a request is in flight, so every button waits. */
  busy?: boolean
  /** Replaces the Confirm button's words, e.g. "Confirm Wander". */
  confirmLabel?: string
  /** Shows the hint and the button as a warning: this move gives up something. */
  warn?: boolean
  /** Wander is chosen. Leave out to hide the Wander button (it only shows in the move phase). */
  wandering?: boolean
  onToggleWander?: () => void
  /** Wander can't be chosen while cards are in the bar, or when it isn't your move. */
  wanderDisabled?: boolean
  /** What to do next, or what the placed move costs. */
  hint?: string
  onConfirm: () => void
}

const RETURN_MS = 200
const STICKY = 40 // px a card resists before it comes properly loose
const DRAG_START = 4 // px of movement before a press counts as a drag
const STICKY_FOLLOW = 0.4 // how much of the pointer's movement a card follows while it is still sticky

/** How far a card follows the pointer: sluggishly at first (sticky), then 1:1 once it is free. */
const stick = (distance: number) => (distance < STICKY ? distance * STICKY_FOLLOW : distance - (STICKY - STICKY * STICKY_FOLLOW))

type Mode = 'move' | 'block' | 'attack' | 'event' | 'town' | 'hire' | 'recover' | 'discard'

/** What the bar shows in each phase: the counter's icon and label, and what to say when it is empty. */
const MODE_LOOK: Record<Mode, { icon: string; label: string; empty: string }> = {
  [PHASE.MOVE]: { icon: '#a-boot', label: 'Move', empty: 'Drag a card up from your hand to play it for Move' },
  [PHASE.BLOCK]: { icon: '#a-block', label: 'Block', empty: 'Drag cards up to Block, or confirm with none' },
  [PHASE.ATTACK]: { icon: '#a-attack', label: 'Attack', empty: 'Drag cards up to Attack, or confirm with none to flee' },
  [PHASE.EVENT]: { icon: '#a-command', label: 'Answer', empty: 'Pick a way to answer, then drag cards up' },
  [PHASE.TOWN]: { icon: '#a-recover', label: 'Town', empty: 'The Town gives you 2 Recover for free' },
  [PHASE.HIRE]: { icon: '#a-command', label: 'Command', empty: 'Pick who to hire, then drag up Command to pay' },
  [PHASE.RECOVER]: { icon: '#a-recover', label: 'Recover', empty: 'Drag Recover cards up from your hand, or skip' },
  [PHASE.DISCARD]: { icon: '#a-scar', label: 'Discard', empty: 'Drag any cards you want to discard up from your hand' },
}

/** What a played card says when hovered, by phase. */
function cardTitle(mode: Mode, card: ActionCardData, play: MovePlay): string {
  if (mode === PHASE.DISCARD) return `${card.name}: to be discarded. Click it, or drag it out of the bar, to keep it`

  if (mode === PHASE.EVENT) return `${card.name}: worth ${play.value}. Click it to take it back`

  if (mode === PHASE.HIRE) return `${card.name}: Command ${play.value}. Click it to take it back`

  const worth = mode === PHASE.BLOCK || mode === PHASE.ATTACK ? `${MODE_LOOK[mode].label} ${play.value} ${play.element}`
    : mode === PHASE.RECOVER ? `Recover ${play.value}` : `Move ${play.value}${play.sideways ? ' (sideways)' : ''}`

  return `${card.name}: ${worth}. Click it, or drag it out of the bar, to take it back`
}

/** The small badge on a played card, by phase. */
function cardBadge(mode: Mode, play: MovePlay): string {
  if (mode === PHASE.DISCARD) return 'discard'

  if (mode === PHASE.RECOVER) return `Recover ${play.value}`

  if (mode === PHASE.BLOCK || mode === PHASE.ATTACK) return `+${play.value} ${play.element}`

  return `+${play.value}${play.sideways ? ' sideways' : ''}`
}

interface Floating { left: number; top: number; width: number; height: number; home: { left: number; top: number }; returning: boolean }

/**
 * One played card. Click it to take it back, or drag it: it is a little sticky at first,
 * and if you let go outside the bar it goes back to your hand. Let go inside the bar and it slides back.
 */
function PlayedCardView({ played, area, mode, onTakeBack }: { played: PlayedCard; area: RefObject<HTMLElement | null>; mode: Mode; onTakeBack: (slug: string) => void }) {
  const { card, play } = played
  const elementRef = useRef<HTMLButtonElement>(null)
  const press = useRef<{ startX: number; startY: number; left: number; top: number; moved: boolean } | null>(null)
  const timer = useRef<number>(undefined)
  const dragged = useRef(false) // a drag ends with a click on the same button, which must not count as a plain click
  const [float, setFloat] = useState<Floating | null>(null)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const down = (pointerEvent: React.PointerEvent<HTMLButtonElement>) => {
    if (pointerEvent.button !== 0 || float) return
    const rect = elementRef.current!.getBoundingClientRect()
    press.current = { startX: pointerEvent.clientX, startY: pointerEvent.clientY, left: rect.left, top: rect.top, moved: false }
    pointerEvent.currentTarget.setPointerCapture?.(pointerEvent.pointerId)
  }

  const move = (pointerEvent: React.PointerEvent<HTMLButtonElement>) => {
    const pressState = press.current

    if (!pressState) return
    const deltaX = pointerEvent.clientX - pressState.startX
    const deltaY = pointerEvent.clientY - pressState.startY
    const dist = Math.hypot(deltaX, deltaY)

    if (!pressState.moved && dist < DRAG_START) return
    pressState.moved = true
    const factor = dist === 0 ? 0 : stick(dist) / dist
    const rect = elementRef.current!.getBoundingClientRect()
    setFloat({ left: pressState.left + deltaX * factor, top: pressState.top + deltaY * factor, width: rect.width, height: rect.height, home: { left: pressState.left, top: pressState.top }, returning: false })
  }

  const letGo = (pointerEvent: React.PointerEvent<HTMLButtonElement>) => {
    const pressState = press.current
    press.current = null

    if (!pressState?.moved || !float) return
    dragged.current = true
    const bounds = area.current?.getBoundingClientRect()
    const inside = !!bounds && pointerEvent.clientX >= bounds.left && pointerEvent.clientX <= bounds.right && pointerEvent.clientY >= bounds.top && pointerEvent.clientY <= bounds.bottom

    if (!inside) {
      setFloat(null)
      onTakeBack(cardKey(card))

      return
    }

    setFloat({ ...float, left: float.home.left, top: float.home.top, returning: true })
    timer.current = window.setTimeout(() => setFloat(null), RETURN_MS)
  }

  const cancel = () => {
    press.current = null
    setFloat(null)
  }

  const sideways = mode === PHASE.MOVE && play.sideways ? ' sideways' : ''

  return (
    <>
      <button
        ref={elementRef}
        type="button"
        className={`play-card${sideways}${float ? ' lifted' : ''}`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={letGo}
        onPointerCancel={cancel}
        onClick={() => {
          if (dragged.current) {
            dragged.current = false

            return
          }

          onTakeBack(cardKey(card))
        }}

        aria-label={`Take back ${card.name}`}
        title={cardTitle(mode, card, play)}
      >
        <span className="play-card-scale"><ActionCard card={card} /></span>
        <span className="play-card-badge">{cardBadge(mode, play)}</span>
      </button>
      {float &&
        createPortal(
          <div
            className={`play-card play-card-float${sideways}`}
            aria-hidden="true"
            style={{
              left: float.left, top: float.top, width: float.width, height: float.height,
              transition: float.returning ? `left ${RETURN_MS}ms ease-out, top ${RETURN_MS}ms ease-out` : undefined,
            }}

          >
            <span className="play-card-scale"><ActionCard card={card} /></span>
          </div>,
          document.body,
        )}

    </>
  )
}

/** Where played cards go, with the running Move total and a Confirm button. After the move it holds the cards to discard, with an End turn button. */
export default function PlayArea({ played, areaRef, confirmEnabled, mode = PHASE.MOVE, confirmLabel, warn = false, wandering = false, onToggleWander, wanderDisabled = false, hint, onTakeBack, onConfirm, onDraw, onRemoveWounds, canRemoveWounds = false, onSkip, busy = false }: Props) {
  const ownRef = useRef<HTMLElement>(null)
  const area = areaRef ?? ownRef
  const total = mode === PHASE.DISCARD ? played.length : sumOf(played.map((playedCard) => playedCard.play.value))
  const look = MODE_LOOK[mode]

  return (
    <section ref={area} className="play-area" aria-label="Cards played this turn">
      <div className="play-counter" aria-live="polite">
        <svg className="play-counter-icon" viewBox="0 0 20 20" aria-hidden="true"><use href={look.icon} /></svg>
        <span className="play-counter-label">{look.label}</span>
        <span className="play-counter-value" data-testid="move-total">{total}</span>
      </div>

      <div className="play-cards">
        {played.length === 0 && (
          <span className="play-empty">
            {look.empty}
          </span>
        )}

        {played.map((playedCard) => (
          <PlayedCardView key={cardKey(playedCard.card)} played={playedCard} area={area} mode={mode} onTakeBack={onTakeBack} />
        ))}

      </div>

      <div className="play-actions">
        {mode === PHASE.MOVE && onToggleWander && (
          <button
            type="button"
            className={`play-wander${wandering ? ' on' : ''}`}
            aria-pressed={wandering}
            disabled={wanderDisabled}
            title="Move for free with no cards. You only take the random token on the tile (or reshuffle at the end tile)."
            onClick={onToggleWander}
          >
            Wander
          </button>
        )}

        {hint && <span className={`play-hint${warn ? ' warn' : ''}`} role="status">{hint}</span>}
        {mode === PHASE.RECOVER || mode === PHASE.TOWN ? (
          <>
            <button type="button" className="play-confirm" disabled={busy || (mode === PHASE.RECOVER && played.length === 0)} onClick={onDraw}
              title={mode === PHASE.TOWN ? 'Draw 2 cards' : 'Draw as many cards as the Recover played'}>
              Draw
            </button>
            <button type="button" className="play-confirm" disabled={busy || (mode === PHASE.RECOVER && played.length === 0) || !canRemoveWounds} onClick={onRemoveWounds}
              title={canRemoveWounds ? 'Remove as many wounds as the Recover played' : 'There are no wounds in your hand or discard pile'}>
              Remove wounds
            </button>
            <button type="button" className="play-wander" disabled={busy || played.length > 0} onClick={onSkip}
              title="Go on to discarding without recovering">
              Skip
            </button>
          </>
        ) : (
          <button type="button" className={`play-confirm${warn ? ' warn' : ''}`} disabled={!confirmEnabled} onClick={onConfirm}>
            {confirmLabel ?? (mode === PHASE.DISCARD ? 'End turn' : 'Confirm move')}
          </button>
        )}

      </div>
    </section>
  )
}

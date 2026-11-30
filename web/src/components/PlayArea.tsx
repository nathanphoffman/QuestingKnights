import { useEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import type { ActionCardData } from '../api/types'
import type { MovePlay } from '../game/movePlay'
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
  mode?: 'move' | 'recover' | 'discard'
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

/** How far a card follows the pointer: sluggishly at first (sticky), then 1:1 once it is free. */
const stick = (d: number) => (d < STICKY ? d * 0.4 : d - (STICKY - STICKY * 0.4))

interface Floating { x: number; y: number; w: number; h: number; home: { x: number; y: number }; returning: boolean }

/**
 * One played card. Click it to take it back, or drag it: it is a little sticky at first,
 * and if you let go outside the bar it goes back to your hand. Let go inside the bar and it slides back.
 */
function PlayedCardView({ played, area, mode, onTakeBack }: { played: PlayedCard; area: RefObject<HTMLElement | null>; mode: 'move' | 'recover' | 'discard'; onTakeBack: (slug: string) => void }) {
  const { card, play } = played
  const ref = useRef<HTMLButtonElement>(null)
  const press = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null)
  const timer = useRef<number>(undefined)
  const dragged = useRef(false) // a drag ends with a click on the same button, which must not count as a plain click
  const [float, setFloat] = useState<Floating | null>(null)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const down = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || float) return
    const r = ref.current!.getBoundingClientRect()
    press.current = { x: e.clientX, y: e.clientY, left: r.left, top: r.top, moved: false }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  const move = (e: React.PointerEvent<HTMLButtonElement>) => {
    const p = press.current

    if (!p) return
    const dx = e.clientX - p.x
    const dy = e.clientY - p.y
    const dist = Math.hypot(dx, dy)

    if (!p.moved && dist < DRAG_START) return
    p.moved = true
    const k = dist === 0 ? 0 : stick(dist) / dist
    const r = ref.current!.getBoundingClientRect()
    setFloat({ x: p.left + dx * k, y: p.top + dy * k, w: r.width, h: r.height, home: { x: p.left, y: p.top }, returning: false })
  }

  const up = (e: React.PointerEvent<HTMLButtonElement>) => {
    const p = press.current
    press.current = null

    if (!p?.moved || !float) return
    dragged.current = true
    const box = area.current?.getBoundingClientRect()
    const inside = !!box && e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom

    if (!inside) {
      setFloat(null)
      onTakeBack(card.slug)

      return
    }

    setFloat({ ...float, x: float.home.x, y: float.home.y, returning: true })
    timer.current = window.setTimeout(() => setFloat(null), RETURN_MS)
  }

  const cancel = () => {
    press.current = null
    setFloat(null)
  }

  const sideways = mode === 'move' && play.sideways ? ' sideways' : ''

  return (
    <>
      <button
        ref={ref}
        type="button"
        className={`play-card${sideways}${float ? ' lifted' : ''}`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
        onClick={() => {
          if (dragged.current) {
            dragged.current = false

            return
          }

          onTakeBack(card.slug)
        }}

        aria-label={`Take back ${card.name}`}
        title={mode === 'discard' ? `${card.name}: to be discarded. Click it, or drag it out of the bar, to keep it` : mode === 'recover' ? `${card.name}: Recover ${play.value}. Click it, or drag it out of the bar, to take it back` : `${card.name}: Move ${play.value}${play.sideways ? ' (sideways)' : ''}. Click it, or drag it out of the bar, to take it back`}
      >
        <span className="play-card-scale"><ActionCard card={card} /></span>
        <span className="play-card-badge">{mode === 'discard' ? 'discard' : mode === 'recover' ? `Recover ${play.value}` : `+${play.value}${play.sideways ? ' sideways' : ''}`}</span>
      </button>
      {float &&
        createPortal(
          <div
            className={`play-card play-card-float${sideways}`}
            aria-hidden="true"
            style={{
              left: float.x, top: float.y, width: float.w, height: float.h,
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
export default function PlayArea({ played, areaRef, confirmEnabled, mode = 'move', confirmLabel, warn = false, wandering = false, onToggleWander, wanderDisabled = false, hint, onTakeBack, onConfirm, onDraw, onRemoveWounds, canRemoveWounds = false, onSkip, busy = false }: Props) {
  const ownRef = useRef<HTMLElement>(null)
  const area = areaRef ?? ownRef
  const total = mode === 'discard' ? played.length : played.reduce((sum, p) => sum + p.play.value, 0)

  return (
    <section ref={area} className="play-area" aria-label="Cards played this turn">
      <div className="play-counter" aria-live="polite">
        <svg className="play-counter-icon" viewBox="0 0 20 20" aria-hidden="true"><use href={mode === 'discard' ? '#a-scar' : mode === 'recover' ? '#a-recover' : '#a-boot'} /></svg>
        <span className="play-counter-label">{mode === 'discard' ? 'Discard' : mode === 'recover' ? 'Recover' : 'Move'}</span>
        <span className="play-counter-value" data-testid="move-total">{total}</span>
      </div>

      <div className="play-cards">
        {played.length === 0 && (
          <span className="play-empty">
            {mode === 'discard' ? 'Drag any cards you want to discard up from your hand'
              : mode === 'recover' ? 'Drag Recover cards up from your hand, or skip'
              : 'Drag a card up from your hand to play it for Move'}
          </span>
        )}

        {played.map((p) => (
          <PlayedCardView key={p.card.slug} played={p} area={area} mode={mode} onTakeBack={onTakeBack} />
        ))}

      </div>

      <div className="play-actions">
        {mode === 'move' && onToggleWander && (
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
        {mode === 'recover' ? (
          <>
            <button type="button" className="play-confirm" disabled={busy || played.length === 0} onClick={onDraw}
              title="Draw as many cards as the Recover played">
              Draw
            </button>
            <button type="button" className="play-confirm" disabled={busy || played.length === 0 || !canRemoveWounds} onClick={onRemoveWounds}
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
            {confirmLabel ?? (mode === 'discard' ? 'End turn' : 'Confirm move')}
          </button>
        )}

      </div>
    </section>
  )
}

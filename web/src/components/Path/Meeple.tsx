import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const RETURN_MS = 220

function Figure({ colour }: { colour: string }) {
  return (
    <>
      <ellipse cx="15" cy="36" rx="12" ry="3.6" fill="rgba(0,0,0,.6)" />
      <g stroke="#2b1d12" strokeWidth="1.2" strokeLinejoin="round">
        <path d="M5 34c0-9 3-14 10-14s10 5 10 14z" fill={colour} />
        <path d="M15 21V34" fill="none" strokeWidth=".8" />
        <path d="M8 13a7 7 0 0114 0v7H8z" fill="#c9ccd3" />
        <path d="M10 14h10" stroke="#2b1d12" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M15 6c-1-3 2-5 4-3-1 1-2 2-2 3z" fill={colour} strokeWidth=".9" />
      </g>
    </>
  )
}

interface Drag { left: number; top: number; width: number; height: number; home: { left: number; top: number }; returning: boolean }

/**
 * A little knight pawn in a player's colour. Pick it up and drag it anywhere on screen. When you let go,
 * `onRelease` can accept the spot (the pawn has moved); otherwise it slides back to where it started.
 */
export default function Meeple({ colour, label, draggable = true, active = false, onRelease }: {
  colour: string
  label: string
  /** False for pawns that belong to someone else: they can't be picked up. */
  draggable?: boolean
  /** True for the knight that moves next: it glows. */
  active?: boolean
  /** Called with where the pointer was let go. Return true if the pawn was placed there; otherwise it slides back. */
  onRelease?: (pointerX: number, pointerY: number) => boolean
}) {
  const elementRef = useRef<SVGSVGElement>(null)
  const grab = useRef({ offsetX: 0, offsetY: 0 })
  const timer = useRef<number>(undefined)
  const [drag, setDrag] = useState<Drag | null>(null)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const down = (pointerEvent: React.PointerEvent<SVGSVGElement>) => {
    if (!draggable || pointerEvent.button !== 0 || drag) return
    const rect = elementRef.current!.getBoundingClientRect()
    grab.current = { offsetX: pointerEvent.clientX - rect.left, offsetY: pointerEvent.clientY - rect.top }
    pointerEvent.currentTarget.setPointerCapture?.(pointerEvent.pointerId)
    setDrag({ left: rect.left, top: rect.top, width: rect.width, height: rect.height, home: { left: rect.left, top: rect.top }, returning: false })
  }

  const move = (pointerEvent: React.PointerEvent<SVGSVGElement>) => {
    setDrag((dragState) => (dragState && !dragState.returning ? { ...dragState, left: pointerEvent.clientX - grab.current.offsetX, top: pointerEvent.clientY - grab.current.offsetY } : dragState))
  }

  const release = (pointerX?: number, pointerY?: number) => {
    if (!drag || drag.returning) return

    if (pointerX !== undefined && pointerY !== undefined && onRelease?.(pointerX, pointerY)) {
      setDrag(null)

      return
    }

    setDrag({ ...drag, left: drag.home.left, top: drag.home.top, returning: true })
    timer.current = window.setTimeout(() => setDrag(null), RETURN_MS)
  }

  return (
    <>
      <svg
        ref={elementRef}
        className={['meeple', drag && 'lifted', !draggable && 'fixed', active && 'active'].filter(Boolean).join(' ')}
        viewBox="0 0 30 40"
        role="img"
        aria-label={label}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(pointerEvent) => release(pointerEvent.clientX, pointerEvent.clientY)}
        onPointerCancel={() => release()}
      >
        <title>{label}</title>
        <Figure colour={colour} />
      </svg>
      {drag &&
        createPortal(
          <svg
            className="meeple-float"
            viewBox="0 0 30 40"
            aria-hidden="true"
            style={{
              left: drag.left, top: drag.top, width: drag.width, height: drag.height,
              transition: drag.returning ? `left ${RETURN_MS}ms ease-out, top ${RETURN_MS}ms ease-out` : undefined,
            }}

          >
            <Figure colour={colour} />
          </svg>,
          document.body,
        )}

    </>
  )
}

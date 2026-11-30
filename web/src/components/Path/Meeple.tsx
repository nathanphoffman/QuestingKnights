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

interface Drag { x: number; y: number; w: number; h: number; home: { x: number; y: number }; returning: boolean }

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
  onRelease?: (x: number, y: number) => boolean
}) {
  const ref = useRef<SVGSVGElement>(null)
  const grab = useRef({ dx: 0, dy: 0 })
  const timer = useRef<number>(undefined)
  const [drag, setDrag] = useState<Drag | null>(null)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const down = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggable || e.button !== 0 || drag) return
    const r = ref.current!.getBoundingClientRect()
    grab.current = { dx: e.clientX - r.left, dy: e.clientY - r.top }
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDrag({ x: r.left, y: r.top, w: r.width, h: r.height, home: { x: r.left, y: r.top }, returning: false })
  }

  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    setDrag((d) => (d && !d.returning ? { ...d, x: e.clientX - grab.current.dx, y: e.clientY - grab.current.dy } : d))
  }

  const release = (x?: number, y?: number) => {
    if (!drag || drag.returning) return

    if (x !== undefined && y !== undefined && onRelease?.(x, y)) {
      setDrag(null)

      return
    }

    setDrag({ ...drag, x: drag.home.x, y: drag.home.y, returning: true })
    timer.current = window.setTimeout(() => setDrag(null), RETURN_MS)
  }

  return (
    <>
      <svg
        ref={ref}
        className={`meeple${drag ? ' lifted' : ''}${draggable ? '' : ' fixed'}${active ? ' active' : ''}`}
        viewBox="0 0 30 40"
        role="img"
        aria-label={label}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => release(e.clientX, e.clientY)}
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
              left: drag.x, top: drag.y, width: drag.w, height: drag.h,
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

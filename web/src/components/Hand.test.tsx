import { createRef } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ActionCardData } from '../api/types'
import Hand from './Hand'

const make = (slug: string, name: string): ActionCardData => ({
  id: 1, slug, name, packet: 'tristan', variant: 'standard', effects: [{ type: 'attack', value: 2 }],
  basicText: 'Attack 2.', poweredText: 'Attack 4.', canPlaySideways: true,
})

const cards = [make('a', 'Swift Blade'), make('b', 'Forest Road'), make('c', 'Royal Bidding')]

const slotOf = (name: string) =>
  Number.parseInt(screen.getByLabelText(name).closest<HTMLElement>('.hand-card')!.style.getPropertyValue('--x')) / 112

it('shows every card in the hand', () => {
  render(<Hand cards={cards} />)
  expect(screen.getAllByRole('img')).toHaveLength(3)
  expect(screen.getByText('Swift Blade')).toBeInTheDocument()
})

it('re-orders when a card is dragged sideways and dropped in the hand', () => {
  render(<Hand cards={cards} />)
  const first = screen.getByLabelText('Swift Blade').closest('.hand-card')!
  fireEvent.pointerDown(first, { clientX: 100, clientY: 500, button: 0 })
  fireEvent.pointerMove(first, { clientX: 330, clientY: 500 }) // ~2 slots right
  fireEvent.pointerUp(first, { clientX: 330, clientY: 500 })
  expect(slotOf('Swift Blade')).toBe(2)
  expect(slotOf('Forest Road')).toBe(0)
  expect(slotOf('Royal Bidding')).toBe(1)
})

it('returns the card to where it was when dropped far above the hand', () => {
  render(<Hand cards={cards} />)
  const first = screen.getByLabelText('Swift Blade').closest('.hand-card')!
  fireEvent.pointerDown(first, { clientX: 100, clientY: 500, button: 0 })
  fireEvent.pointerMove(first, { clientX: 330, clientY: 100 })
  fireEvent.pointerUp(first, { clientX: 330, clientY: 100 })
  expect(slotOf('Swift Blade')).toBe(0)
})

it('tucks a dragged card back into the hand after the drop, but not a plain click', () => {
  render(<Hand cards={cards} />)
  const first = screen.getByLabelText('Swift Blade').closest('.hand-card')!
  fireEvent.pointerDown(first, { clientX: 100, clientY: 500, button: 0 })
  fireEvent.pointerUp(first, { clientX: 100, clientY: 500 })
  expect(first).not.toHaveClass('is-settled') // click: stays up

  fireEvent.pointerDown(first, { clientX: 100, clientY: 500, button: 0 })
  fireEvent.pointerMove(first, { clientX: 330, clientY: 500 })
  fireEvent.pointerUp(first, { clientX: 330, clientY: 500 })
  expect(first).toHaveClass('is-settled') // dragged: drops back
  fireEvent.pointerLeave(first)
  expect(first).not.toHaveClass('is-settled')
})

it('shows the whole hand full-screen while Shift is held, and hides it on release', () => {
  render(<Hand cards={cards} />)
  expect(document.querySelector('.hand-spread')).toBeNull()
  fireEvent.keyDown(window, { key: 'Shift' })
  expect(document.querySelectorAll('.hand-spread .gqa-card')).toHaveLength(3)
  fireEvent.keyUp(window, { key: 'Shift' })
  expect(document.querySelector('.hand-spread')).toBeNull()
})

it('plays a card when it is dragged high above the hand and let go', () => {
  const onPlay = vi.fn()
  render(<Hand cards={cards} onPlay={onPlay} />)
  const first = screen.getByLabelText('Swift Blade').closest('.hand-card')!
  fireEvent.pointerDown(first, { clientX: 100, clientY: 500, button: 0 })
  fireEvent.pointerMove(first, { clientX: 110, clientY: 100 })
  fireEvent.pointerUp(first, { clientX: 110, clientY: 100 })
  expect(onPlay).toHaveBeenCalledWith('a')
})

it('does not play a card that is only dragged sideways', () => {
  const onPlay = vi.fn()
  render(<Hand cards={cards} onPlay={onPlay} />)
  const first = screen.getByLabelText('Swift Blade').closest('.hand-card')!
  fireEvent.pointerDown(first, { clientX: 100, clientY: 500, button: 0 })
  fireEvent.pointerMove(first, { clientX: 330, clientY: 480 })
  fireEvent.pointerUp(first, { clientX: 330, clientY: 480 })
  expect(onPlay).not.toHaveBeenCalled()
})

it('plays the focused card with Enter', () => {
  const onPlay = vi.fn()
  render(<Hand cards={cards} onPlay={onPlay} />)
  fireEvent.keyDown(screen.getByLabelText('Forest Road').closest('.hand-card')!, { key: 'Enter' })
  expect(onPlay).toHaveBeenCalledWith('b')
})

describe('snapping to the play bar', () => {
  // A bar whose bottom edge is at y = 300.
  const bar = () => {
    const el = document.createElement('section')
    el.getBoundingClientRect = () => ({ bottom: 300, top: 200, left: 0, right: 800, width: 800, height: 100, x: 0, y: 200, toJSON: () => ({}) })
    const ref = createRef<HTMLElement>() as { current: HTMLElement | null }
    ref.current = el

    return { el, ref }
  }

  const dragTo = (x: number, y: number, onPlay = vi.fn(), ref = bar()) => {
    render(<Hand cards={cards} onPlay={onPlay} dropZone={ref.ref} />)
    const first = screen.getByLabelText('Swift Blade').closest('.hand-card')!
    fireEvent.pointerDown(first, { clientX: 100, clientY: 600, button: 0 })
    fireEvent.pointerMove(first, { clientX: x, clientY: y })

    return { first, onPlay, ...ref, release: () => fireEvent.pointerUp(first, { clientX: x, clientY: y }) }
  }

  it('plays a card let go a little below the bar', () => {
    const t = dragTo(100, 360) // 60px below the bar, inside the 80px margin
    t.release()
    expect(t.onPlay).toHaveBeenCalledWith('a')
  })

  it('does not play a card let go well below the bar', () => {
    const t = dragTo(100, 450)
    t.release()
    expect(t.onPlay).not.toHaveBeenCalled()
  })

  it('lights up the bar while a card is close enough, and stops when let go', () => {
    const t = dragTo(100, 340)
    expect(t.el).toHaveClass('drop-ready')
    t.release()
    expect(t.el).not.toHaveClass('drop-ready')
  })

  it('does not light up the bar when the card is far from it', () => {
    const t = dragTo(100, 500)
    expect(t.el).not.toHaveClass('drop-ready')
  })
})

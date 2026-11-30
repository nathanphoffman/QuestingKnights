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
  const playBar = () => {
    const element = document.createElement('section')
    element.getBoundingClientRect = () => ({ bottom: 300, top: 200, left: 0, right: 800, width: 800, height: 100, x: 0, y: 200, toJSON: () => ({}) })
    const elementRef = createRef<HTMLElement>() as { current: HTMLElement | null }
    elementRef.current = element

    return { el: element, ref: elementRef }
  }

  const dragTo = (pointerX: number, pointerY: number, onPlay = vi.fn(), elementRef = playBar()) => {
    render(<Hand cards={cards} onPlay={onPlay} dropZone={elementRef.ref} />)
    const first = screen.getByLabelText('Swift Blade').closest('.hand-card')!
    fireEvent.pointerDown(first, { clientX: 100, clientY: 600, button: 0 })
    fireEvent.pointerMove(first, { clientX: pointerX, clientY: pointerY })

    return { first, onPlay, ...elementRef, release: () => fireEvent.pointerUp(first, { clientX: pointerX, clientY: pointerY }) }
  }

  it('plays a card let go a little below the bar', () => {
    const dragged = dragTo(100, 360) // 60px below the bar, inside the 80px margin
    dragged.release()
    expect(dragged.onPlay).toHaveBeenCalledWith('a')
  })

  it('does not play a card let go well below the bar', () => {
    const dragged = dragTo(100, 450)
    dragged.release()
    expect(dragged.onPlay).not.toHaveBeenCalled()
  })

  it('lights up the bar while a card is close enough, and stops when let go', () => {
    const dragged = dragTo(100, 340)
    expect(dragged.el).toHaveClass('drop-ready')
    dragged.release()
    expect(dragged.el).not.toHaveClass('drop-ready')
  })

  it('does not light up the bar when the card is far from it', () => {
    const dragged = dragTo(100, 500)
    expect(dragged.el).not.toHaveClass('drop-ready')
  })
})

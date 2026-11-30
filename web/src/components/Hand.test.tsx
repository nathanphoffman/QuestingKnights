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

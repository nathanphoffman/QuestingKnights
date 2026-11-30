import { render, screen } from '@testing-library/react'
import type { ActionCardData } from '../api/types'
import DeckPiles from './DeckPiles'

const card = (slug: string, name: string): ActionCardData => ({
  id: 1, slug, name, packet: 'tristan', variant: 'standard', effects: [{ type: 'move', value: 2 }],
  basicText: 'Move 2.', poweredText: 'Move 4.', canPlaySideways: true,
})

it('shows how many cards are left to draw', () => {
  render(<DeckPiles drawCount={2} discard={[]} />)
  expect(screen.getByLabelText('Draw pile: 2 cards')).toBeInTheDocument()
})

it('shows an empty discard pile before anything is used', () => {
  render(<DeckPiles drawCount={2} discard={[]} />)
  expect(screen.getByLabelText('Discard pile: 0 cards')).toBeInTheDocument()
  expect(screen.getByLabelText('Discard pile: 0 cards').querySelector('.gqa-card')).toBeNull()
})

it('shows the last card used on top of the discard pile and lists them all on hover', () => {
  render(<DeckPiles drawCount={0} discard={[card('a', 'Forest Road'), card('b', 'Swift Blade')]} />)
  const pile = screen.getByLabelText('Discard pile: 2 cards')
  expect(pile.querySelector('.gqa-card')).toHaveAttribute('aria-label', 'Swift Blade')
  expect(pile).toHaveAttribute('title', 'Discarded: Forest Road, Swift Blade')
})

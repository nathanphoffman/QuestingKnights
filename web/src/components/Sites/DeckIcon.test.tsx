import { render, screen } from '@testing-library/react'
import DeckIcon from './DeckIcon'
import type { DeckKind } from './deckMeta'

it.each<[DeckKind, string]>([
  ['citizens', 'Citizens deck'],
  ['hollows', 'Hollows deck'],
  ['beasts', 'Beasts deck'],
  ['companions', 'Companions deck'],
])('draws a card icon for the %s deck', (deck, label) => {
  render(<DeckIcon deck={deck} />)
  expect(screen.getByRole('img', { name: label })).toBeInTheDocument()
})

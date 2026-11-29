import { render, screen } from '@testing-library/react'
import type { MonsterCardData } from '../api/types'
import Hand from './Hand'
import GlyphSprite from './MonsterCard/GlyphSprite'

const dragon: MonsterCardData = {
  id: 1, slug: 'red-dragon', name: 'The Red Dragon', artKey: 'red-dragon', site: 'Dinas Emrys',
  flavour: 'Beneath the tower...', armour: 9, armourMods: [{ type: 'fire', value: 2 }],
  attack: 5, attackMods: [{ type: 'ice', value: -2 }], renown: 5, loot: 2, relics: 1, fleeRenownLoss: 2,
  keywords: [{ name: 'Brutal', rules: 'you take 2 wounds if you lose to this monster.' }],
}

it('renders one card per item with its stats and modifiers', () => {
  render(
    <>
      <GlyphSprite />
      <Hand cards={[dragon, dragon, dragon]} />
    </>,
  )
  expect(screen.getAllByRole('img', { name: /Enemy card: The Red Dragon/ })).toHaveLength(3)
  expect(screen.getAllByTitle('Armour 9')).toHaveLength(3)
  expect(screen.getAllByTitle('−2 against Ice')).toHaveLength(3)
  expect(screen.getAllByTitle('Flee: lose 2 renown to run away')).toHaveLength(3)
})

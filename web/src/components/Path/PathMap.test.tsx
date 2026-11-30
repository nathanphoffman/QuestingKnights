import { render, screen } from '@testing-library/react'
import type { BiomeData, PathTileData } from '../../api/types'
import PathMap from './PathMap'

const plains: BiomeData = { key: 'plains', name: 'Plains', tier: 'easy', primary: 'celyddon', secondary: 'camelot' }
const hills: BiomeData = { key: 'hills', name: 'Hills', tier: 'easy', primary: 'albion', secondary: 'camlann' }
const forest: BiomeData = { key: 'forest', name: 'Forest', tier: 'easy', primary: 'camlann', secondary: 'avalon' }
const path: PathTileData[] = [{ from: plains, to: hills }, { from: hills, to: forest }]

it('shows one tile per pair with an arrow between them', () => {
  render(<PathMap path={path} />)
  expect(screen.getByLabelText('Plains and Hills')).toBeInTheDocument()
  expect(screen.getByLabelText('Hills and Forest')).toBeInTheDocument()
  expect(screen.getAllByText('→')).toHaveLength(1)
})

it('shows the primary Loot big on top and the secondary small below', () => {
  render(<PathMap path={[path[0]]} />)
  const [primary, secondary] = screen.getByLabelText('Plains and Hills').querySelectorAll('.path-half:first-child .path-primary, .path-half:first-child .path-secondary')
  expect(primary).toHaveAttribute('aria-label', 'Celyddon')
  expect(primary).toHaveClass('path-primary')
  expect(secondary).toHaveAttribute('aria-label', 'Camelot')
  expect(secondary).toHaveClass('path-secondary')
})

it('shows nothing before the game has a path', () => {
  const { container } = render(<PathMap path={[]} />)
  expect(container).toBeEmptyDOMElement()
})

it('draws a scene behind every biome the server can roll', () => {
  const keys = ['road', 'plains', 'hills', 'forest', 'coast', 'desert', 'mountains', 'swamp', 'tundra', 'wasteland']

  const biome = (biomeKey: string): BiomeData => ({ key: biomeKey, name: biomeKey, tier: 'easy', primary: 'albion', secondary: 'avalon' })
  const tiles = keys.slice(1).map((biomeKey, index) => ({ from: biome(keys[index]), to: biome(biomeKey) }))
  const { container } = render(<PathMap path={tiles} />)
  expect(container.querySelectorAll('.path-art')).toHaveLength(tiles.length * 2)
  expect([...container.querySelectorAll('.path-art')].every((value) => value.childElementCount > 0)).toBe(true)
})

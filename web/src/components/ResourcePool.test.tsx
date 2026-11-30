import { render, screen } from '@testing-library/react'
import ResourcePool from './ResourcePool'

it('shows all five Loot, each at 0 to start', () => {
  render(<ResourcePool />)

  for (const name of ['Albion', 'Camlann', 'Celyddon', 'Camelot', 'Avalon'])
    expect(screen.getByLabelText(`${name}: 0`)).toBeInTheDocument()
  expect(screen.getByText('0 / 5 carried')).toBeInTheDocument()
})

it('shows how many of each Loot are carried and the total', () => {
  render(<ResourcePool resources={{ albion: 1, camlann: 0, celyddon: 2, camelot: 0, avalon: 1 }} />)
  expect(screen.getByLabelText('Celyddon: 2')).toHaveTextContent('2')
  expect(screen.getByLabelText('Camlann: 0')).toHaveTextContent('0')
  expect(screen.getByText('4 / 5 carried')).toBeInTheDocument()
})

it('marks each Loot with its own kind so it can be tinted', () => {
  render(<ResourcePool />)
  expect(screen.getByLabelText('Celyddon: 0').querySelector('svg')).toHaveAttribute('data-loot', 'celyddon')
  expect(screen.getByLabelText('Camlann: 0').querySelector('svg')).toHaveAttribute('data-loot', 'camlann')
})

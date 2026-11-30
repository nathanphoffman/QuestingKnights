import { render, screen } from '@testing-library/react'
import type { BiomeData } from '../../api/types'
import Board from './Board'

const plains: BiomeData = { key: 'plains', name: 'Plains', tier: 'easy', primary: 'celyddon', secondary: 'camelot' }
const hills: BiomeData = { key: 'hills', name: 'Hills', tier: 'easy', primary: 'albion', secondary: 'camlann' }

it('shows the tiles in the order given, left to right', () => {
  render(<Board tiles={[plains, plains, hills, plains, hills, hills]} />)
  expect(screen.getAllByRole('listitem').map((li) => li.getAttribute('aria-label')))
    .toEqual(['Plains', 'Plains', 'Hills', 'Plains', 'Hills', 'Hills'])
})

it('shows a placeholder when there are no tiles yet', () => {
  render(<Board tiles={[]} />)
  expect(screen.getByText('The table awaits...')).toBeInTheDocument()
})

import { act, fireEvent, render, screen } from '@testing-library/react'
import type { BiomeData, PlayerState } from '../../api/types'
import Board from './Board'

const plains: BiomeData = { key: 'plains', name: 'Plains', tier: 'easy', primary: 'celyddon', secondary: 'camelot' }
const hills: BiomeData = { key: 'hills', name: 'Hills', tier: 'easy', primary: 'albion', secondary: 'camlann' }

it('shows the tiles in the order given, left to right', () => {
  render(<Board tiles={[plains, plains, hills, plains, hills, hills]} />)
  expect(screen.getAllByRole('listitem').map((li) => li.getAttribute('aria-label')))
    .toEqual(['Start', 'Plains', 'Plains', 'Hills', 'Plains', 'Hills', 'Hills', 'Great Deed'])
})

it('shows a placeholder when there are no tiles yet', () => {
  render(<Board tiles={[]} />)
  expect(screen.getByText('The table awaits...')).toBeInTheDocument()
})

const player = (userId: string, userName: string, seat: number, heroes: string[]): PlayerState =>
  ({ userId, userName, isMe: false, seat, heroes, ready: true })

it('puts two knights on the start tile for every player, one per hero', () => {
  render(<Board tiles={[plains, hills]} players={[player('1', 'Ann', 0, ['arthur', 'merlin']), player('2', 'Bob', 1, ['isolde', 'tristan'])]} />)
  const start = screen.getByLabelText('Start')
  expect(start.querySelectorAll('.meeple')).toHaveLength(4)
  expect(screen.getByLabelText('Ann: Arthur')).toBeInTheDocument()
  expect(screen.getByLabelText('Bob: Isolde')).toBeInTheDocument()
})

it('always starts the board with the start tile', () => {
  render(<Board tiles={[hills, plains]} players={[]} />)
  expect(screen.getAllByRole('listitem')[0]).toHaveAttribute('aria-label', 'Start')
})

describe('dragging a knight', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  const board = () => render(<Board tiles={[plains, hills]} players={[player('1', 'Ann', 0, ['arthur', 'merlin'])]} />)

  it('lifts a copy that follows the pointer', () => {
    board()
    const knight = screen.getByLabelText('Ann: Arthur')
    fireEvent.pointerDown(knight, { clientX: 10, clientY: 10, button: 0 })
    fireEvent.pointerMove(knight, { clientX: 300, clientY: 200 })
    const floating = document.body.querySelector<SVGElement>('.meeple-float')!
    expect(floating).not.toBeNull()
    expect(floating.style.left).toBe('290px')
    expect(floating.style.top).toBe('190px')
    expect(knight).toHaveClass('lifted')
  })

  it('snaps back to where it started when let go', () => {
    board()
    const knight = screen.getByLabelText('Ann: Arthur')
    fireEvent.pointerDown(knight, { clientX: 10, clientY: 10, button: 0 })
    fireEvent.pointerMove(knight, { clientX: 300, clientY: 200 })
    fireEvent.pointerUp(knight)
    expect(document.body.querySelector<SVGElement>('.meeple-float')!.style.left).toBe('0px')
    act(() => { vi.advanceTimersByTime(300) })
    expect(document.body.querySelector('.meeple-float')).toBeNull()
    expect(knight).not.toHaveClass('lifted')
  })
})

it('always ends the board with the Great Deed tile', () => {
  render(<Board tiles={[hills, plains]} players={[]} />)
  const items = screen.getAllByRole('listitem')
  expect(items[items.length - 1]).toHaveAttribute('aria-label', 'Great Deed')
})

describe('the Great Deeds on the ending tile', () => {
  const deedsAt = (day?: number) => {
    render(<Board tiles={[hills, plains]} players={[]} day={day} />)
    return screen.getByLabelText('Great Deed')
  }

  it('offers the same four deeds, scaled to day 1 by default', () => {
    const end = deedsAt()
    expect(end).toHaveTextContent('Fight monsters lvl 1+2')
    expect(end).toHaveTextContent('Offering: 5 random resources')
    expect(end).toHaveTextContent('2 Events')
    expect(end).toHaveTextContent('Rest: free deck reshuffle')
  })

  it('scales the offering and the events with the day', () => {
    const end = deedsAt(3)
    expect(end).toHaveTextContent('Offering: 15 random resources')
    expect(end).toHaveTextContent('6 Events')
  })

  it.each([[1, '1+2'], [2, '1+2+3'], [3, '1+1+2+2+3'], [4, '1+1+2+2+3+3'], [5, '1+1+2+2+3+3']])(
    'lines up the monsters for day %i as %s', (day, monsters) => {
      expect(deedsAt(day)).toHaveTextContent(`Fight monsters lvl ${monsters}`)
    })
})

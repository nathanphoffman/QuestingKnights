import { act, fireEvent, render, screen } from '@testing-library/react'
import type { BiomeData, BoardTileData, PlayerState, TileContent } from '../../api/types'
import Board from './Board'

const plains: BiomeData = { key: 'plains', name: 'Plains', tier: 'easy', primary: 'celyddon', secondary: 'camelot' }
const hills: BiomeData = { key: 'hills', name: 'Hills', tier: 'easy', primary: 'albion', secondary: 'camlann' }

const tile = (biome: BiomeData, content: TileContent = 'primary', cost = 1, token: BoardTileData['token'] = null): BoardTileData => ({ biome, content, cost, token })

it('shows the tiles in the order given, left to right', () => {
  render(<Board tiles={[tile(plains), tile(plains, 'town'), tile(hills), tile(plains, 'secondary'), tile(hills, 'citizens'), tile(hills, 'castle')]} />)
  expect(screen.getAllByRole('listitem').map((listItem) => listItem.getAttribute('aria-label')))
    .toEqual(['Start', 'Plains: primary', 'Plains: town', 'Hills: primary', 'Plains: secondary', 'Hills: citizens', 'Hills: castle', 'Great Deed'])
})

describe('the random resource token on each tile', () => {
  it('shows the token waiting on a tile, and nothing once it is taken', () => {
    render(<Board tiles={[tile(plains, 'primary', 1, 'camlann'), tile(plains, 'town', 2, null)]} />)
    expect(screen.getByLabelText('Plains: primary').querySelector('.tile-token')).toHaveAttribute('title', 'Random resource token: Camlann')
    expect(screen.getByLabelText('Plains: town').querySelector('.tile-token')).toBeNull()
  })
})

describe('knights follow the server', () => {
  it('stands each knight on the tile the server says it is on', () => {
    const seatedPlayer = { ...player('1', 'Ann', 0, ['arthur', 'merlin']), positions: { arthur: 1, merlin: 0 } }
    render(<Board tiles={[tile(plains), tile(hills)]} players={[seatedPlayer]} />)
    expect(screen.getByLabelText('Start').querySelectorAll('.meeple')).toHaveLength(1)
    expect(screen.getByLabelText('Plains: primary').querySelector('[aria-label="Ann: Arthur"]')).not.toBeNull()
  })

  it('shows a placed knight on its new tile instead of where the server has it', () => {
    const seatedPlayer = { ...player('1', 'Ann', 0, ['arthur', 'merlin']), positions: { arthur: 0, merlin: 0 } }
    render(<Board tiles={[tile(plains), tile(hills)]} players={[seatedPlayer]} positions={{ arthur: 2 }} />)
    expect(screen.getByLabelText('Hills: primary').querySelector('[aria-label="Ann: Arthur"]')).not.toBeNull()
  })
})

describe('the Move cost on each tile', () => {
  it('shows what it costs to move onto the tile', () => {
    render(<Board tiles={[tile(plains, 'primary', 1), tile(plains, 'citizens', 5)]} />)
    expect(screen.getByLabelText('Move cost 1')).toHaveTextContent('1')
    expect(screen.getByLabelText('Move cost 5')).toHaveTextContent('5')
  })
})

describe('the icon on each tile', () => {
  const iconOf = (dragged: BoardTileData) => {
    render(<Board tiles={[dragged]} />)

    return screen.getAllByRole('listitem')[1].querySelector('.tile-disc svg')!
  }

  it('shows the biome primary Loot on a primary resource tile', () => {
    expect(iconOf(tile(plains, 'primary'))).toHaveAttribute('aria-label', 'Celyddon')
  })

  it('shows the biome secondary Loot on a secondary resource tile', () => {
    expect(iconOf(tile(plains, 'secondary'))).toHaveAttribute('aria-label', 'Camelot')
  })

  it.each<[TileContent, string]>([
    ['town', 'Town: 2 Recover'],
    ['village', 'Village: hire 1 companion'],
    ['castle', 'Castle: hire 3 companions'],
    ['witch-tower', 'Witch Tower: draw 2 Hollows cards, then an artifact'],
    ['citizens', 'Citizens deck'],
    ['hollows', 'Hollows deck'],
    ['beasts', 'Beasts deck'],
  ])('shows the %s icon on a site tile', (content, label) => {
    expect(iconOf(tile(hills, content))).toHaveAttribute('aria-label', label)
  })
})

it('shows a placeholder when there are no tiles yet', () => {
  render(<Board tiles={[]} />)
  expect(screen.getByText('The table awaits...')).toBeInTheDocument()
})

const player = (userId: string, userName: string, seat: number, heroes: string[]): PlayerState =>
  ({ userId, userName, isMe: false, seat, heroes, ready: true, positions: {}, resources: { albion: 0, camlann: 0, celyddon: 0, camelot: 0, avalon: 0 } })

it('puts two knights on the start tile for every player, one per hero', () => {
  render(<Board tiles={[tile(plains), tile(hills)]} players={[player('1', 'Ann', 0, ['arthur', 'merlin']), player('2', 'Bob', 1, ['isolde', 'tristan'])]} />)
  const start = screen.getByLabelText('Start')
  expect(start.querySelectorAll('.meeple')).toHaveLength(4)
  expect(screen.getByLabelText('Ann: Arthur')).toBeInTheDocument()
  expect(screen.getByLabelText('Bob: Isolde')).toBeInTheDocument()
})

it('always starts the board with the start tile', () => {
  render(<Board tiles={[tile(hills), tile(plains)]} players={[]} />)
  expect(screen.getAllByRole('listitem')[0]).toHaveAttribute('aria-label', 'Start')
})

describe('dragging a knight', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  const board = () => render(<Board tiles={[tile(plains), tile(hills)]} players={[player('1', 'Ann', 0, ['arthur', 'merlin'])]} />)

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
  render(<Board tiles={[tile(hills), tile(plains)]} players={[]} />)
  const items = screen.getAllByRole('listitem')
  expect(items[items.length - 1]).toHaveAttribute('aria-label', 'Great Deed')
})

describe('the Great Deeds on the ending tile', () => {
  const deedsAt = (questDay?: number) => {
    render(<Board tiles={[tile(hills), tile(plains)]} players={[]} day={questDay} />)

    return screen.getByLabelText('Great Deed')
  }

  it('offers the same four deeds, scaled to day 1 by default', () => {
    const endTile = deedsAt()
    expect(endTile).toHaveTextContent('Fight monsters lvl 1+2')
    expect(endTile).toHaveTextContent('Offering: 5 random resources')
    expect(endTile).toHaveTextContent('2 Events')
    expect(endTile).toHaveTextContent('Rest: free deck reshuffle')
  })

  it('scales the offering and the events with the day', () => {
    const endTile = deedsAt(3)
    expect(endTile).toHaveTextContent('Offering: 15 random resources')
    expect(endTile).toHaveTextContent('6 Events')
  })

  it.each([[1, '1+2'], [2, '1+2+3'], [3, '1+1+2+2+3'], [4, '1+1+2+2+3+3'], [5, '1+1+2+2+3+3']])(
    'lines up the monsters for day %i as %s', (questDay, monsters) => {
      expect(deedsAt(questDay)).toHaveTextContent(`Fight monsters lvl ${monsters}`)
    })
})

describe('reach and knights on tiles', () => {
  const tiles = [tile(plains, 'primary', 1), tile(plains, 'town', 2), tile(hills, 'citizens', 5)]

  it('greys out tiles that cannot be reached and lights up the ones that can', () => {
    render(<Board tiles={tiles} states={{ tiles: ['pay', 'none', 'pay'], end: 'free' }} />)
    const slots = screen.getAllByRole('listitem').slice(1, 4)
    expect(slots[0]).toHaveClass('reach')
    expect(slots[1]).toHaveClass('dim')
    expect(slots[2]).toHaveClass('reach')
  })

  it('lights a wander tile differently from a tile the cards can pay for', () => {
    render(<Board tiles={tiles} states={{ tiles: ['free', 'pay', 'none'], end: 'free' }} />)
    const slots = screen.getAllByRole('listitem').slice(1, 4)
    expect(slots[0]).toHaveClass('free')
    expect(slots[0]).not.toHaveClass('reach')
    expect(slots[1]).toHaveClass('reach')
  })

  it('lights up or greys out the end tile too', () => {
    const { unmount } = render(<Board tiles={tiles} states={{ tiles: ['none', 'none', 'none'], end: 'free' }} />)
    expect(screen.getByLabelText('Great Deed')).toHaveClass('free')
    unmount()
    render(<Board tiles={tiles} states={{ tiles: ['none', 'none', 'none'], end: 'none' }} />)
    expect(screen.getByLabelText('Great Deed')).toHaveClass('dim')
  })

  it('shows every tile normally when there is no reach information', () => {
    render(<Board tiles={tiles} />)
    const slots = screen.getAllByRole('listitem').slice(1, 4)
    slots.forEach((slot) => { expect(slot).not.toHaveClass('dim'); expect(slot).not.toHaveClass('reach') })
  })

  it('stands a knight on the tile it has moved to, and off the start tile', () => {
    render(<Board tiles={tiles} players={[player('1', 'Ann', 0, ['arthur', 'merlin'])]} positions={{ arthur: 2 }} />)
    expect(screen.getByLabelText('Start').querySelectorAll('.meeple')).toHaveLength(1)
    expect(screen.getByLabelText('Plains: town').querySelectorAll('.meeple')).toHaveLength(1)
    expect(screen.getByLabelText('Plains: town').querySelector('[aria-label="Ann: Arthur"]')).not.toBeNull()
  })

  it('hands a dropped knight to onPawnDrop with the tile it landed on', () => {
    const onPawnDrop = vi.fn(() => true)
    const mine = { ...player('1', 'Ann', 0, ['arthur', 'merlin']), isMe: true }
    render(<Board tiles={tiles} players={[mine]} onPawnDrop={onPawnDrop} turnHero="arthur" />)
    const slot = screen.getByLabelText('Plains: town')
    document.elementsFromPoint = () => [slot]
    const knight = screen.getByLabelText('Ann: Arthur')
    fireEvent.pointerDown(knight, { clientX: 0, clientY: 0, button: 0 })
    fireEvent.pointerMove(knight, { clientX: 200, clientY: 50 })
    fireEvent.pointerUp(knight, { clientX: 200, clientY: 50 })
    expect(onPawnDrop).toHaveBeenCalledWith('arthur', 2)
  })

  it('does not let you pick up your knight that is not the one to move next', () => {
    const onPawnDrop = vi.fn(() => true)
    const mine = { ...player('1', 'Ann', 0, ['arthur', 'merlin']), isMe: true }
    render(<Board tiles={tiles} players={[mine]} onPawnDrop={onPawnDrop} turnHero="arthur" />)
    const knight = screen.getByLabelText('Ann: Merlin')
    fireEvent.pointerDown(knight, { clientX: 0, clientY: 0, button: 0 })
    fireEvent.pointerMove(knight, { clientX: 200, clientY: 50 })
    expect(document.querySelector('.meeple-float')).toBeNull()
  })

  it('makes the knight that moves next glow', () => {
    const mine = { ...player('1', 'Ann', 0, ['arthur', 'merlin']), isMe: true }
    render(<Board tiles={tiles} players={[mine]} turnHero="arthur" />)
    expect(screen.getByLabelText('Ann: Arthur')).toHaveClass('active')
    expect(screen.getByLabelText('Ann: Merlin')).not.toHaveClass('active')
  })

  it('locks every knight until you have chosen how to move', () => {
    const onPawnDrop = vi.fn(() => true)
    const mine = { ...player('1', 'Ann', 0, ['arthur', 'merlin']), isMe: true }
    render(<Board tiles={tiles} players={[mine]} onPawnDrop={onPawnDrop} turnHero="arthur" locked />)
    const knight = screen.getByLabelText('Ann: Arthur')
    fireEvent.pointerDown(knight, { clientX: 0, clientY: 0, button: 0 })
    fireEvent.pointerMove(knight, { clientX: 200, clientY: 50 })
    expect(document.querySelector('.meeple-float')).toBeNull()
    expect(knight).toHaveClass('active') // it still glows, so you can see whose move it is
  })

  it('does not let you pick up another player\'s knight', () => {
    const onPawnDrop = vi.fn(() => true)
    const theirs = { ...player('2', 'Bob', 1, ['isolde', 'tristan']), isMe: false }
    render(<Board tiles={tiles} players={[theirs]} onPawnDrop={onPawnDrop} />)
    const knight = screen.getByLabelText('Bob: Isolde')
    fireEvent.pointerDown(knight, { clientX: 0, clientY: 0, button: 0 })
    fireEvent.pointerMove(knight, { clientX: 200, clientY: 50 })
    expect(document.querySelector('.meeple-float')).toBeNull()
  })
})

describe('the end tile', () => {
  const tiles = [tile(plains), tile(hills)]

  it('shows the knights that have reached it', () => {
    const seatedPlayer = { ...player('1', 'Ann', 0, ['arthur', 'merlin']), positions: { arthur: 3, merlin: 0 } } // 2 board tiles, so the end is 3
    render(<Board tiles={tiles} players={[seatedPlayer]} />)
    expect(screen.getByLabelText('Great Deed').querySelector('[aria-label="Ann: Arthur"]')).not.toBeNull()
    expect(screen.getByLabelText('Start').querySelector('[aria-label="Ann: Merlin"]')).not.toBeNull()
  })

  it('takes a dropped knight like any tile, as the position after the last board tile', () => {
    const onPawnDrop = vi.fn(() => true)
    const mine = { ...player('1', 'Ann', 0, ['arthur', 'merlin']), isMe: true }
    render(<Board tiles={tiles} players={[mine]} onPawnDrop={onPawnDrop} turnHero="arthur" />)
    const endTile = screen.getByLabelText('Great Deed')
    document.elementsFromPoint = () => [endTile]
    const knight = screen.getByLabelText('Ann: Arthur')
    fireEvent.pointerDown(knight, { clientX: 0, clientY: 0, button: 0 })
    fireEvent.pointerMove(knight, { clientX: 400, clientY: 50 })
    fireEvent.pointerUp(knight, { clientX: 400, clientY: 50 })
    expect(onPawnDrop).toHaveBeenCalledWith('arthur', 3)
  })
})

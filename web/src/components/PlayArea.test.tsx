import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ActionCardData } from '../api/types'
import PlayArea, { type PlayedCard } from './PlayArea'

const card = (slug: string, name: string, type: 'move' | 'attack', value: number): ActionCardData => ({
  id: 1, slug, name, packet: 'tristan', variant: 'standard', effects: [{ type, value }],
  basicText: '', poweredText: '', canPlaySideways: true,
})

const played: PlayedCard[] = [
  { card: card('a', 'Forest Road', 'move', 3), play: { value: 3, sideways: false } },
  { card: card('b', 'Swift Blade', 'attack', 4), play: { value: 1, sideways: true } },
]

it('adds up the Move of every card played', () => {
  render(<PlayArea played={played} onTakeBack={() => {}} confirmEnabled={false} onConfirm={() => {}} />)
  expect(screen.getByTestId('move-total')).toHaveTextContent('4')
  expect(screen.getByText('+3')).toBeInTheDocument()
  expect(screen.getByText('+1 sideways')).toBeInTheDocument()
})

it('cannot confirm until a move is ready', () => {
  render(<PlayArea played={[]} onTakeBack={() => {}} confirmEnabled={false} onConfirm={() => {}} />)
  expect(screen.getByTestId('move-total')).toHaveTextContent('0')
  expect(screen.getByRole('button', { name: /confirm move/i })).toBeDisabled()
})

it('confirms when a move is ready, and shows the hint', () => {
  const onConfirm = vi.fn()
  render(<PlayArea played={played} onTakeBack={() => {}} confirmEnabled hint="Arthur to Plains costs 4 Move." onConfirm={onConfirm} />)
  fireEvent.click(screen.getByRole('button', { name: /confirm move/i }))
  expect(onConfirm).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('status')).toHaveTextContent('Arthur to Plains costs 4 Move.')
})

it('lets a played card be taken back', () => {
  const onTakeBack = vi.fn()
  render(<PlayArea played={played} onTakeBack={onTakeBack} confirmEnabled={false} onConfirm={() => {}} />)
  fireEvent.click(screen.getByRole('button', { name: 'Take back Swift Blade' }))
  expect(onTakeBack).toHaveBeenCalledWith('b')
})

it('lays a card on its side when it was played sideways', () => {
  render(<PlayArea played={played} onTakeBack={() => {}} confirmEnabled={false} onConfirm={() => {}} />)
  expect(screen.getByRole('button', { name: 'Take back Swift Blade' })).toHaveClass('sideways')
  expect(screen.getByRole('button', { name: 'Take back Forest Road' })).not.toHaveClass('sideways')
})

describe('dragging a played card', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  const drag = (target: { x: number; y: number }, release: { x: number; y: number }) => {
    const onTakeBack = vi.fn()
    render(<PlayArea played={played} onTakeBack={onTakeBack} confirmEnabled={false} onConfirm={() => {}} />)
    const button = screen.getByRole('button', { name: 'Take back Swift Blade' })
    fireEvent.pointerDown(button, { clientX: 0, clientY: 0, button: 0 })
    fireEvent.pointerMove(button, { clientX: target.x, clientY: target.y })
    fireEvent.pointerUp(button, { clientX: release.x, clientY: release.y })
    fireEvent.click(button) // the browser sends a click after a drag too

    return { onTakeBack, button }
  }

  it('takes the card back when it is let go outside the bar', () => {
    const { onTakeBack } = drag({ x: 300, y: 300 }, { x: 300, y: 300 })
    expect(onTakeBack).toHaveBeenCalledTimes(1)
    expect(onTakeBack).toHaveBeenCalledWith('b')
  })

  it('slides the card back into the bar when it is let go inside it', () => {
    const { onTakeBack, button } = drag({ x: 300, y: 300 }, { x: 0, y: 0 })
    expect(document.querySelector('.play-card-float')).not.toBeNull()
    act(() => { vi.advanceTimersByTime(300) })
    expect(document.querySelector('.play-card-float')).toBeNull()
    expect(button).not.toHaveClass('lifted')
    expect(onTakeBack).not.toHaveBeenCalled()
  })

  it('is sticky: a small drag only moves the card part of the way', () => {
    render(<PlayArea played={played} onTakeBack={() => {}} confirmEnabled={false} onConfirm={() => {}} />)
    const button = screen.getByRole('button', { name: 'Take back Swift Blade' })
    fireEvent.pointerDown(button, { clientX: 0, clientY: 0, button: 0 })
    fireEvent.pointerMove(button, { clientX: 20, clientY: 0 })
    expect(document.querySelector<HTMLElement>('.play-card-float')!.style.left).toBe('8px')
    fireEvent.pointerMove(button, { clientX: 100, clientY: 0 })
    expect(document.querySelector<HTMLElement>('.play-card-float')!.style.left).toBe('76px')
  })
})

describe('after the move, in the discard phase', () => {
  const marked: PlayedCard[] = [{ card: card('b', 'Swift Blade', 'attack', 4), play: { value: 1, sideways: false } }]

  it('counts the cards to discard and offers to end the turn', () => {
    render(<PlayArea played={marked} mode="discard" confirmEnabled onTakeBack={() => {}} onConfirm={() => {}} />)
    expect(screen.getByTestId('move-total')).toHaveTextContent('1')
    expect(screen.getByText('Discard')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'End turn' })).toBeEnabled()
    expect(screen.getByText('discard')).toBeInTheDocument()
  })

  it('lets you end the turn with nothing to discard', () => {
    const onConfirm = vi.fn()
    render(<PlayArea played={[]} mode="discard" confirmEnabled onTakeBack={() => {}} onConfirm={onConfirm} />)
    fireEvent.click(screen.getByRole('button', { name: 'End turn' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('does not lay cards on their side when discarding', () => {
    render(<PlayArea played={[{ ...marked[0], play: { value: 1, sideways: true } }]} mode="discard" confirmEnabled onTakeBack={() => {}} onConfirm={() => {}} />)
    expect(screen.getByRole('button', { name: 'Take back Swift Blade' })).not.toHaveClass('sideways')
  })
})

describe('a wander', () => {
  it('warns on the button and the hint, so it is clear that only the token is taken', () => {
    render(
      <PlayArea played={[]} confirmEnabled confirmLabel="Confirm Wander" warn hint="Wander: only the token." onTakeBack={() => {}} onConfirm={() => {}} />,
    )

    expect(screen.getByRole('button', { name: 'Confirm Wander' })).toHaveClass('warn')
    expect(screen.getByRole('status')).toHaveClass('warn')
  })

  it('does not warn on an ordinary move', () => {
    render(<PlayArea played={[]} confirmEnabled hint="Arthur to Plains costs 4 Move." onTakeBack={() => {}} onConfirm={() => {}} />)
    expect(screen.getByRole('button', { name: 'Confirm move' })).not.toHaveClass('warn')
  })
})

describe('the Wander button', () => {
  it('shows in the move phase, pressed when wandering, and toggles', () => {
    const onToggleWander = vi.fn()
    render(<PlayArea played={[]} confirmEnabled={false} wandering onToggleWander={onToggleWander} onTakeBack={() => {}} onConfirm={() => {}} />)
    const button = screen.getByRole('button', { name: 'Wander' })
    expect(button).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(button)
    expect(onToggleWander).toHaveBeenCalledTimes(1)
  })

  it('can be disabled, for example while cards are in the bar', () => {
    render(<PlayArea played={played} confirmEnabled={false} onToggleWander={() => {}} wanderDisabled onTakeBack={() => {}} onConfirm={() => {}} />)
    expect(screen.getByRole('button', { name: 'Wander' })).toBeDisabled()
  })

  it('is not there in the discard phase, or when there is nothing to toggle', () => {
    const { unmount } = render(<PlayArea played={[]} mode="discard" confirmEnabled onToggleWander={() => {}} onTakeBack={() => {}} onConfirm={() => {}} />)
    expect(screen.queryByRole('button', { name: 'Wander' })).toBeNull()
    unmount()
    render(<PlayArea played={[]} confirmEnabled={false} onTakeBack={() => {}} onConfirm={() => {}} />)
    expect(screen.queryByRole('button', { name: 'Wander' })).toBeNull()
  })
})

describe('in the recover phase', () => {
  const heal: PlayedCard[] = [{ card: card('h', 'Healing Draught', 'move', 2), play: { value: 2, sideways: false } }]
  const props = { mode: 'recover' as const, confirmEnabled: false, onTakeBack: () => {}, onConfirm: () => {} }

  it('totals the Recover played and offers Draw, Remove wounds and Skip', () => {
    render(<PlayArea played={heal} canRemoveWounds {...props} />)
    expect(screen.getByTestId('move-total')).toHaveTextContent('2')
    expect(screen.getByRole('button', { name: 'Draw' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Remove wounds' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Skip' })).toBeDisabled() // cards are in the bar
  })

  it('greys out Remove wounds when there are no wounds in the hand or discard pile', () => {
    render(<PlayArea played={heal} canRemoveWounds={false} {...props} />)
    expect(screen.getByRole('button', { name: 'Remove wounds' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Draw' })).toBeEnabled()
  })

  it('needs cards to draw or heal, and lets you skip without any', () => {
    const onSkip = vi.fn()
    render(<PlayArea played={[]} canRemoveWounds onSkip={onSkip} {...props} />)
    expect(screen.getByRole('button', { name: 'Draw' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Remove wounds' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    expect(onSkip).toHaveBeenCalled()
  })

  it('sends the chosen way to spend the Recover', () => {
    const onDraw = vi.fn()
    const onRemoveWounds = vi.fn()
    render(<PlayArea played={heal} canRemoveWounds onDraw={onDraw} onRemoveWounds={onRemoveWounds} {...props} />)
    fireEvent.click(screen.getByRole('button', { name: 'Draw' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove wounds' }))
    expect(onDraw).toHaveBeenCalledTimes(1)
    expect(onRemoveWounds).toHaveBeenCalledTimes(1)
  })
})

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

  const drag = (to: { x: number; y: number }, release: { x: number; y: number }) => {
    const onTakeBack = vi.fn()
    render(<PlayArea played={played} onTakeBack={onTakeBack} confirmEnabled={false} onConfirm={() => {}} />)
    const button = screen.getByRole('button', { name: 'Take back Swift Blade' })
    fireEvent.pointerDown(button, { clientX: 0, clientY: 0, button: 0 })
    fireEvent.pointerMove(button, { clientX: to.x, clientY: to.y })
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

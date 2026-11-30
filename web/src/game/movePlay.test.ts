import type { ActionCardData, CardEffect } from '../api/types'
import { moveValue } from './movePlay'

const card = (effects: CardEffect[], canPlaySideways = true): ActionCardData => ({
  id: 1, slug: 'c', name: 'C', packet: 'tristan', variant: 'standard', effects,
  basicText: '', poweredText: '', canPlaySideways,
})

it('counts a Move card for the amount it says', () => {
  expect(moveValue(card([{ type: 'move', value: 3 }]))).toEqual({ value: 3, sideways: false })
})

it('counts the Move side of a hybrid card', () => {
  expect(moveValue(card([{ type: 'move', value: 2 }, { type: 'attack', value: 1 }]))).toEqual({ value: 2, sideways: false })
  expect(moveValue(card([{ type: 'attack', value: 4 }, { type: 'move', value: 1 }]))).toEqual({ value: 1, sideways: false })
})

it('plays any other card sideways for 1', () => {
  expect(moveValue(card([{ type: 'attack', value: 4 }]))).toEqual({ value: 1, sideways: true })
  expect(moveValue(card([{ type: 'command', value: 2 }]))).toEqual({ value: 1, sideways: true })
})

it('plays Recover cards and Wounds sideways for 1 too: every card can be played for Move', () => {
  expect(moveValue(card([{ type: 'recover', value: 2 }], false))).toEqual({ value: 1, sideways: true })
  expect(moveValue(card([], false))).toEqual({ value: 1, sideways: true })
})

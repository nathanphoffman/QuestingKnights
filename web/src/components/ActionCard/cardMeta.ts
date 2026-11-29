import type { ActionType } from '../../api/types'

/** Per-type look: icon, colour, and the Loot that powers it. Every card of a type shares these. */
export interface TypeMeta {
  label: string
  glyph: string // symbol id in the action sprite
  art: string
  colour: string
  lootId: string
  lootClass: string
  lootName: string
  lootTitle: string
  poweredBg: string
}

export const TYPE_META: Record<ActionType, TypeMeta> = {
  move: {
    label: 'Move', glyph: 'a-boot', art: 'e-move', colour: '#3f7a32', lootId: 'l-leaf', lootClass: 'l-leaf',
    lootName: 'Celyddon', lootTitle: 'Spend 1 Celyddon (Oak leaf, Verdant)', poweredBg: '#dfe8cf',
  },
  attack: {
    label: 'Attack', glyph: 'a-attack', art: 'e-attack', colour: '#a3171f', lootId: 'l-talon', lootClass: 'l-talon',
    lootName: 'Camlann', lootTitle: "Spend 1 Camlann (Raptor's talon, Crimson)", poweredBg: '#f2d2cf',
  },
  block: {
    label: 'Block', glyph: 'a-block', art: 'e-block', colour: '#7c8189', lootId: 'l-pebble', lootClass: 'l-pebble',
    lootName: 'Albion', lootTitle: 'Spend 1 Albion (Rounded stone, White/grey)', poweredBg: '#e2e3e6',
  },
  command: {
    label: 'Command', glyph: 'a-command', art: 'e-command', colour: '#b3861a', lootId: 'l-coin', lootClass: 'l-coin',
    lootName: 'Camelot', lootTitle: 'Spend 1 Camelot (Struck coin, Gold)', poweredBg: '#f3e4b6',
  },
  recover: {
    label: 'Recover', glyph: 'a-recover', art: 'e-recover', colour: '#2f6db3', lootId: 'l-droplet', lootClass: 'l-droplet',
    lootName: 'Avalon', lootTitle: 'Spend 1 Avalon (Water drop, Azure)', poweredBg: '#d4e2f2',
  },
}

/** Ultimate versions get their own embellished emblem when one exists. */
export const ULTIMATE_ART: Partial<Record<ActionType, string>> = { attack: 'e-attack-ult' }

export const PACKET_META = {
  tristan: { name: 'Tristan', glyph: 'a-harp' },
  isolde: { name: 'Isolde', glyph: 'a-swallow' },
} as const

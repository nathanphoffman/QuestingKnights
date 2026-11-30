import type { LootKind } from '../../api/types'

/** The sprite symbol and display name for each Loot. The symbols carry their own colours. */
export const LOOT: Record<LootKind, { symbol: string; name: string }> = {
  albion: { symbol: 'l-pebble', name: 'Albion' },
  camlann: { symbol: 'l-talon', name: 'Camlann' },
  celyddon: { symbol: 'l-leaf', name: 'Celyddon' },
  camelot: { symbol: 'l-coin', name: 'Camelot' },
  avalon: { symbol: 'l-droplet', name: 'Avalon' },
}

export const LOOT_KINDS = Object.keys(LOOT) as LootKind[]

export type Resources = Record<LootKind, number>

export const NO_RESOURCES: Resources = { albion: 0, camlann: 0, celyddon: 0, camelot: 0, avalon: 0 }

/** A player can carry at most this many Loot in total. */
export const MAX_RESOURCES = 5

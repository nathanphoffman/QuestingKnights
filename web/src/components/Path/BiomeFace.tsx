import type { BiomeData, LootKind } from '../../api/types'
import BiomeArt from './BiomeArt'
import './pathMap.css'

/** The sprite symbol (and name) for each Loot. The symbols carry their own colours. */
const LOOT: Record<LootKind, { symbol: string; name: string }> = {
  albion: { symbol: 'l-pebble', name: 'Albion' },
  camlann: { symbol: 'l-talon', name: 'Camlann' },
  celyddon: { symbol: 'l-leaf', name: 'Celyddon' },
  camelot: { symbol: 'l-coin', name: 'Camelot' },
  avalon: { symbol: 'l-droplet', name: 'Avalon' },
}

const LootIcon = ({ loot, className }: { loot: LootKind; className: string }) => (
  <svg className={className} viewBox="0 0 40 40" role="img" aria-label={LOOT[loot].name}>
    <title>{LOOT[loot].name}</title>
    <use href={`#${LOOT[loot].symbol}`} />
  </svg>
)

/** One biome: its scene, primary Loot big on top, secondary small below, and its name. */
export default function BiomeFace({ biome, className = '' }: { biome: BiomeData; className?: string }) {
  return (
    <div className={`path-half ${className}`.trim()} data-tier={biome.tier}>
      <BiomeArt biomeKey={biome.key} />
      <LootIcon loot={biome.primary} className="path-primary" />
      <LootIcon loot={biome.secondary} className="path-secondary" />
      <span className="path-name">{biome.name}</span>
    </div>
  )
}

import type { BiomeData } from '../../api/types'
import LootIcon from '../Loot/LootIcon'
import BiomeArt from './BiomeArt'
import './pathMap.css'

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

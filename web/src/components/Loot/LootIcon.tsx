import type { LootKind } from '../../api/types'
import { LOOT } from './lootMeta'
import './loot.css'

export default function LootIcon({ loot, className }: { loot: LootKind; className?: string }) {
  return (
    <svg className={className} data-loot={loot} viewBox="0 0 40 40" role="img" aria-label={LOOT[loot].name}>
      <title>{LOOT[loot].name}</title>
      <use href={`#${LOOT[loot].symbol}`} />
    </svg>
  )
}

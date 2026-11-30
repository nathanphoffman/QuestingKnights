import { sumOf } from '../game/movePlay'
import LootIcon from './Loot/LootIcon'
import { LOOT, LOOT_KINDS, MAX_RESOURCES, NO_RESOURCES, type Resources } from './Loot/lootMeta'
import './resourcePool.css'

/** The Loot you are carrying: each kind's icon with how many you have. */
export default function ResourcePool({ resources = NO_RESOURCES }: { resources?: Resources }) {
  const total = sumOf(LOOT_KINDS.map((kind) => resources[kind]))

  return (
    <section className="resource-pool" aria-label="Your resources">
      <ul className="resource-list">
        {LOOT_KINDS.map((kind) => (
          <li key={kind} className="resource" title={`${LOOT[kind].name}: ${resources[kind]}`} aria-label={`${LOOT[kind].name}: ${resources[kind]}`}>
            <LootIcon loot={kind} className="resource-icon" />
            <span className="resource-count">{resources[kind]}</span>
          </li>
        ))}

      </ul>
      <span className="resource-total">{total} / {MAX_RESOURCES} carried</span>
    </section>
  )
}

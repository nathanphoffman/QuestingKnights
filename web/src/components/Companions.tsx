import type { CompanionData } from '../api/types'
import './companions.css'

interface Props {
  label: string
  companions: CompanionData[]
  /** Slugs shown as pressed. */
  chosen: string[]
  /** Show what each costs to hire. */
  showCost?: boolean
  onClick: (slug: string) => void
}

/** A row of companions: the ones on offer to hire, or the ones you have. */
export default function Companions({ label, companions, chosen, showCost = false, onClick }: Props) {
  if (companions.length === 0) return null

  return (
    <section className="companions" aria-label={label}>
      <b>{label}</b>
      {companions.map(({ card, cost, ready }) => (
        <button key={card.slug} type="button" className="companion" aria-pressed={chosen.includes(card.slug)} disabled={!ready} onClick={() => onClick(card.slug)}>
          <span>{card.name}</span>
          <span>{card.basicText}{showCost ? ` Costs ${cost} Command.` : ready ? '' : ' Used.'}</span>
        </button>
      ))}
    </section>
  )
}

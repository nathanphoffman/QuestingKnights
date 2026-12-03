import type { ActionType, EventOutcome, QuestEventData } from '../api/types'
import { TYPE_META } from './ActionCard/cardMeta'
import './eventCard.css'

const describe = ({ renown, loot, wounds }: EventOutcome) =>
  [
    renown && `${renown > 0 ? '+' : ''}${renown} Renown`,
    loot && `${loot > 0 ? '+' : ''}${loot} Loot`,
    wounds && `${wounds} wound${wounds > 1 ? 's' : ''}`,
  ].filter(Boolean).join(', ')

/** The event being answered, with a button for each symbol that can answer it. */
export default function EventCard({ event, chosen, onChoose }: { event: QuestEventData; chosen: ActionType; onChoose: (type: ActionType) => void }) {
  return (
    <section className="event-card" aria-label={`Event: ${event.name}`}>
      <h3>{event.name}</h3>
      <p><i>{event.text}</i></p>
      <div>
        {event.options.map(({ type, needed }) => (
          <button key={type} type="button" aria-pressed={chosen === type} onClick={() => onChoose(type)}>
            {TYPE_META[type].label} {needed}
          </button>
        ))}
      </div>
      <p>Succeed: {describe(event.reward)}. Turns sour: {describe(event.penalty)}.</p>
    </section>
  )
}

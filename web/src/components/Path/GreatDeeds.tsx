import type { ReactNode } from 'react'

interface Deed { key: string; text: string; icon: ReactNode }

/** The monsters to fight at the end of each day, by monster level. Days past the last one repeat the last line-up. */
const MONSTERS_BY_DAY = ['1+2', '1+2+3', '1+1+2+2+3', '1+1+2+2+3+3']

const monstersFor = (day: number) => MONSTERS_BY_DAY[Math.min(Math.max(day, 1), MONSTERS_BY_DAY.length) - 1]

/** The four Great Deeds on offer at the end of a map. Same options every time; numbers grow with the day. */
function greatDeeds(day: number): Deed[] {
  return [
    { key: 'fight', text: `Fight monsters lvl ${monstersFor(day)}`, icon: <path d="M11 2h2v13h4v2h-4v5h-2v-5H7v-2h4z" /> },
    {
      key: 'offering', text: `Offering: ${5 * day} random resources`,
      icon: <path d="M9 3h6l-1.2 3C17.6 7.5 20 11 20 15c0 3.5-3.5 6-8 6s-8-2.5-8-6c0-4 2.4-7.5 6.2-9z" />,
    },
    {
      key: 'events', text: `${2 * day} Events`,
      icon: <path d="M7 3h10a2 2 0 012 2v11a4 4 0 01-4 4H6a3 3 0 01-3-3v-1h3V5a1 1 0 011-2zM9 7h7v1.6H9zm0 3.5h7v1.6H9z" fillRule="evenodd" />,
    },
    { key: 'rest', text: 'Rest: free deck reshuffle', icon: <path d="M15 3a9 9 0 100 18 9 9 0 01-6-9 9 9 0 016-9z" /> },
  ]
}

/** The Great Deeds as small badges: a symbol in a disc, with what it asks for beside it. */
export default function GreatDeeds({ day }: { day: number }) {
  return (
    <div className="end-deeds">
      {greatDeeds(day).map((d) => (
        <div key={d.key} className="end-deed" title={d.text}>
          <svg className="end-deed-icon" viewBox="0 0 24 24" aria-hidden="true">{d.icon}</svg>
          <span className="end-deed-text">{d.text}</span>
        </div>
      ))}

    </div>
  )
}

import type { HeroState } from '../../api/types'
import { HERO_EMBLEM, HERO_SKILLS, SKILLS, STATUS, paletteStyle } from './heroMeta'
import './characterCard.css'

interface Props {
  hero: HeroState
  /** 'mine' = I chose it, 'taken' = someone else did, 'free' = available. */
  status: (typeof STATUS)[keyof typeof STATUS]
  takenByName?: string
  takenByColour?: string
  /** True when I already have 2 and this one is free: clicking would be rejected. */
  full?: boolean
  onToggle: () => void
}

/** What a screen reader and the hover text say about the card. */
function heroLabel(name: string, status: Props['status'], takenByName?: string, full?: boolean): string {
  if (status === STATUS.MINE) return 'Your hero. Click to put back'

  if (status === STATUS.TAKEN) return `${name}, chosen by ${takenByName}`

  return full ? `${name}. Put one of your heroes back first` : `Choose ${name}`
}

export default function CharacterCard({ hero, status, takenByName, takenByColour, full, onToggle }: Props) {
  const disabled = status === STATUS.TAKEN || (status === STATUS.FREE && full)
  const label = heroLabel(hero.name, status, takenByName, full)

  return (
    <button
      type="button"
      className={`hero hero-${status}${full && status === STATUS.FREE ? ' hero-full' : ''}`}
      style={{ ...paletteStyle(hero.slug), ...(takenByColour ? ({ '--owner': takenByColour } as React.CSSProperties) : {}) }}
      onClick={onToggle}
      disabled={disabled}
      aria-pressed={status === STATUS.MINE}
      aria-label={label}
      title={label}
    >
      {status === STATUS.MINE && (
        <span className="hero-check" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5" /></svg>
        </span>
      )}

      <span className="hero-frame">
        <span className="hero-emblem" aria-hidden="true">
          <svg><use href={`#${HERO_EMBLEM[hero.slug] ?? 'gq-crown'}`} /></svg>
        </span>
        <span className="hero-name">{hero.name}</span>
        <span className="hero-epithet">{hero.epithet}</span>
        <span className="hero-rule" aria-hidden="true" />
        <span className="hero-skills">
          {(HERO_SKILLS[hero.slug] ?? []).map((skillKey) => (
            <span key={skillKey} className="hero-skill" style={{ background: SKILLS[skillKey].colour }} title={SKILLS[skillKey].label}>
              <svg aria-hidden="true"><use href={`#${SKILLS[skillKey].glyph}`} /></svg>
            </span>
          ))}

        </span>
        <span className="hero-focus-label">Gifted in</span>
        <span className="hero-focus">{hero.focus}</span>
        <span className="hero-foot">
          {status === 'mine' && '✓ Your hero'}
          {status === 'taken' && (
            <>
              <i className="hero-dot" /> {takenByName}
            </>
          )}

          {status === 'free' && (full ? 'Put one back' : 'Choose')}
        </span>
      </span>
    </button>
  )
}

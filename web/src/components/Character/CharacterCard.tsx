import type { HeroState } from '../../api/types'
import { HERO_EMBLEM, HERO_SKILLS, SKILLS, paletteStyle } from './heroMeta'
import './characterCard.css'

interface Props {
  hero: HeroState
  /** 'mine' = I chose it, 'taken' = someone else did, 'free' = available. */
  status: 'free' | 'mine' | 'taken'
  takenByName?: string
  takenByColour?: string
  /** True when I already have 2 and this one is free: clicking would be rejected. */
  full?: boolean
  onToggle: () => void
}

export default function CharacterCard({ hero, status, takenByName, takenByColour, full, onToggle }: Props) {
  const disabled = status === 'taken' || (status === 'free' && full)
  const label =
    status === 'mine' ? 'Your hero. Click to put back'
    : status === 'taken' ? `${hero.name}, chosen by ${takenByName}`
    : full ? `${hero.name}. Put one of your heroes back first`
    : `Choose ${hero.name}`

  return (
    <button
      type="button"
      className={`hero hero-${status}${full && status === 'free' ? ' hero-full' : ''}`}
      style={{ ...paletteStyle(hero.slug), ...(takenByColour ? ({ '--owner': takenByColour } as React.CSSProperties) : {}) }}
      onClick={onToggle}
      disabled={disabled}
      aria-pressed={status === 'mine'}
      aria-label={label}
      title={label}
    >
      {status === 'mine' && (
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
          {(HERO_SKILLS[hero.slug] ?? []).map((key) => (
            <span key={key} className="hero-skill" style={{ background: SKILLS[key].colour }} title={SKILLS[key].label}>
              <svg aria-hidden="true"><use href={`#${SKILLS[key].glyph}`} /></svg>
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

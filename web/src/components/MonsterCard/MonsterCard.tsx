import { useId, type ReactNode } from 'react'
import type { ElementType, MonsterCardData, StatModifier } from '../../api/types'
import { ART } from './art'
import DeckIcon from '../Sites/DeckIcon'
import Glyph from './Glyph'
import type { GlyphName } from './GlyphSprite'
import './monsterCard.css'

const ELEMENT_GLYPH: Record<ElementType, GlyphName> = { physical: 'fist', fire: 'flame', ice: 'ice' }
const ELEMENT_LABEL: Record<ElementType, string> = { physical: 'Physical', fire: 'Fire', ice: 'Ice' }

/** A modifier of 2 reads ×2, and -2 reads ÷2. */
const multiplier = (value: number) => (value < 0 ? `÷${Math.abs(value)}` : `×${value}`)

function Roundel(props: {
  kind: string
  glyph: GlyphName
  value: number
  label: string
  title: string
  mods?: ReactNode
}) {
  return (
    <>
      <div className={`gq-roundel ${props.kind}`} title={props.title}>
        <Glyph name={props.glyph} />
        <b>{props.value}</b>
      </div>
      {props.mods}
      <div className="gq-rlabel">{props.label}</div>
    </>
  )
}

function Mods({ mods, against }: { mods: StatModifier[]; against: string }) {
  if (mods.length === 0) return null

  return (
    <div className="gq-mods">
      {mods.map((modifier) => (
        <div
          key={modifier.type}
          className={`gq-mod ${modifier.type}`}
          title={`${multiplier(modifier.value)} ${ELEMENT_LABEL[modifier.type]} ${against}`}
        >
          {multiplier(modifier.value)}
          <Glyph name={ELEMENT_GLYPH[modifier.type]} />
        </div>
      ))}

    </div>
  )
}

/** Puts the blood icon in front of the word "wounds" in rules text. */
// split() keeps the matched word because of the brackets, so the word stays in the list; WOUND_WORD then spots it again.
const WOUND_SPLIT = /(wounds?)/
const WOUND_WORD = /^wounds?$/

function rulesText(text: string): ReactNode {
  return text.split(WOUND_SPLIT).map((part, index) =>
    WOUND_WORD.test(part) ? (
      <span key={index}>
        <Glyph name="blood" /> {part}
      </span>
    ) : (
      part
    ),
  )
}

export default function MonsterCard({ card }: { card: MonsterCardData }) {
  // Unique per card on the page so SVG gradients/patterns don't collide.
  // useId() can contain colons, which are not safe inside an SVG id, so keep only letters and digits.
  const uniqueId = `gq${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const CardArt = ART[card.artKey]

  return (
    <div className="gq-card" role="img" aria-label={`Enemy card: ${card.name}`}>
      <div className="gq-inner">
        <div className="gq-title">{card.name}</div>

        <div className="gq-margin">
          <Roundel
            kind="armour"
            glyph="armour"
            value={card.armour}
            label="Armour"
            title={`Armour ${card.armour}`}
            mods={<Mods mods={card.armourMods} against="against its Armour" />}
          />
          <Roundel
            kind="attack"
            glyph="sword"
            value={card.attack}
            label="Attack"
            title={`Attack ${card.attack}`}
            mods={<Mods mods={card.attackMods} against="when blocking its Attack" />}
          />
          <div className="gq-gap" aria-hidden="true" />
          <Roundel kind="renown" glyph="renown" value={card.renown} label="Renown" title={`Renown ${card.renown}`} />
          <Roundel kind="loot" glyph="coin" value={card.loot} label="Loot" title="Loot" />
          <Roundel kind="relic" glyph="relic" value={card.relics} label="Relic" title={`Relics ${card.relics}`} />
        </div>

        <div className="gq-art">
          {CardArt ? <CardArt uid={uniqueId} /> : card.deck && <DeckIcon deck={card.deck} />}
          <span className="gq-site">Site: {card.site}</span>
        </div>

        <div className="gq-rules">
          <div className="gq-kw">
            {card.keywords.map((keyword) => (
              <span key={keyword.name} title={`${keyword.name}: ${keyword.rules}`}>
                {keyword.name}
              </span>
            ))}

          </div>
          {card.keywords.map((keyword) => (
            <p key={keyword.name}>
              <b className="gq-kwd">{keyword.name}</b> — {rulesText(keyword.rules)}
            </p>
          ))}

        </div>

        <div className="gq-flavour">{card.flavour}</div>
      </div>

      <div className="gq-seal" title={`Flee: lose ${card.fleeRenownLoss} renown to run away`} role="img" aria-label={`Flee, lose ${card.fleeRenownLoss} renown`}>
        <svg viewBox="0 0 66 66">
          <defs>
            <radialGradient id={`${uniqueId}-wax`} cx="40%" cy="35%" r="70%">
              <stop offset="0" stopColor="#c8392a" />
              <stop offset=".7" stopColor="#8e1f15" />
              <stop offset="1" stopColor="#5e120b" />
            </radialGradient>
          </defs>
          <polygon
            points="66.2,33.0 62.3,38.2 62.7,43.8 61.8,49.6 55.8,52.2 53.3,57.2 49.6,61.8 43.2,61.0 38.5,64.1 33.0,66.2 27.8,62.3 22.2,62.7 16.4,61.8 13.8,55.8 8.8,53.3 4.2,49.6 5.0,43.2 1.9,38.5 -0.2,33.0 3.7,27.8 3.3,22.2 4.2,16.4 10.2,13.8 12.7,8.8 16.4,4.2 22.8,5.0 27.5,1.9 33.0,-0.2 38.2,3.7 43.8,3.3 49.6,4.2 52.2,10.2 57.2,12.7 61.8,16.4 61.0,22.8 64.1,27.5"
            fill={`url(#${uniqueId}-wax)`}
            stroke="#4a0e08"
            strokeWidth=".8"
          />
          <circle cx="33" cy="33" r="23" fill="none" stroke="#f2b3a8" strokeWidth="1" strokeDasharray="2 1.5" opacity=".8" />
          <use href="#gq-retreat" x="25" y="13" width="16" height="16" fill="#ffd9d2" />
          <text x="33" y="42" textAnchor="middle" fontFamily="Uncial Antiqua,serif" fontSize="14" fill="#ffd9d2">
            −{card.fleeRenownLoss}
          </text>
          <text x="33" y="51" textAnchor="middle" fontFamily="EB Garamond,serif" fontSize="6.5" letterSpacing="1.2" fill="#ffd9d2">
            FLEE
          </text>
        </svg>
      </div>
    </div>
  )
}

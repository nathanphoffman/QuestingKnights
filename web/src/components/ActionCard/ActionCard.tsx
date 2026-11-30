import type { ReactNode } from 'react'
import type { ActionCardData } from '../../api/types'
import './actionCard.css'
import { HERO_EMBLEM, HERO_NAME, paletteStyle } from '../Character/heroMeta'
import { TYPE_META, ULTIMATE_ART } from './cardMeta'

const Icon = ({ id, className }: { id: string; className?: string }) => (
  <svg className={className} aria-hidden="true">
    <use href={`#${id}`} />
  </svg>
)

/** Turns rules text into elements: {blood} -> icon, *word* -> italics. */
function richText(text: string): ReactNode {
  return text.split(/(\{\w+\}|\*[^*]+\*)/).map((part, i) => {
    if (part.startsWith('{')) return <Icon key={i} id={`a-${part.slice(1, -1)}`} className="in" />

    if (part.startsWith('*')) return <i key={i}>{part.slice(1, -1)}</i>

    return part
  })
}

export default function ActionCard({ card }: { card: ActionCardData }) {
  const isWound = card.variant === 'wound'
  const isUltimate = card.variant === 'ultimate'
  const [first, second] = card.effects
  const style = paletteStyle(card.packet)
  const classes = ['gqa-card', card.packet && 'figure', isUltimate && 'ult', isWound && 'wound'].filter(Boolean).join(' ')

  if (isWound || !first) {
    return (
      <div className={classes} style={style} role="img" aria-label={card.name}>
        <div className="gqa-inner">
          <div className="gqa-title">{card.name}</div>
          <div className="gqa-wound">
            <Icon id="a-blood" />
          </div>
        </div>
      </div>
    )
  }

  const meta = TYPE_META[first.type]
  const secondMeta = second ? TYPE_META[second.type] : null
  const packet = card.packet ? { name: HERO_NAME[card.packet] ?? card.packet, glyph: HERO_EMBLEM[card.packet] ?? 'a-harp' } : null
  const artId = (isUltimate && ULTIMATE_ART[first.type]) || meta.art
  const artSize = isUltimate && ULTIMATE_ART[first.type] ? 160 : 120
  const roundelTitle = card.effects.map((e) => `${TYPE_META[e.type].label} ${e.value}`).join(' or ')

  return (
    <div className={classes} style={style} role="img" aria-label={card.name}>
      <div className="gqa-inner">
        {secondMeta && second ? (
          <div
            className="gqa-roundel split"
            style={{ background: `linear-gradient(135deg,${meta.colour} 0 50%,${secondMeta.colour} 50% 100%)` }}
            title={roundelTitle}
          >
            <div className="h1">
              <Icon id={meta.glyph} />
              <b>{first.value}</b>
            </div>
            <div className="h2">
              <Icon id={secondMeta.glyph} />
              <b>{second.value}</b>
            </div>
          </div>
        ) : (
          <div className="gqa-roundel" style={{ background: meta.colour }} title={roundelTitle}>
            <Icon id={meta.glyph} />
            <b>{first.value}</b>
            <span>{meta.label}</span>
          </div>
        )}

        {card.canPlaySideways && (
          <div className="gqa-side" title="Play sideways for 1 of any type except Recover">
            <Icon id="a-side" />
          </div>
        )}

        <div className="gqa-title">{card.name}</div>
        {isUltimate && <div className="gqa-banner">Ultimate</div>}

        <div className="gqa-art">
          {secondMeta ? (
            <div className="gqa-pair">
              <svg viewBox="0 0 120 120" style={{ width: 92, height: 92 }}><use href={`#${meta.art}`} /></svg>
              <span className="gqa-or">&amp;</span>
              <svg viewBox="0 0 120 120" style={{ width: 92, height: 92 }}><use href={`#${secondMeta.art}`} /></svg>
            </div>
          ) : (
            <svg
              viewBox={`0 0 ${artSize} ${artSize}`}
              style={{ width: artSize === 160 ? 162 : 118, height: artSize === 160 ? 162 : 118 }}
            >
              <use href={`#${artId}`} />
            </svg>
          )}

        </div>

        <div className="gqa-basic"><span>{richText(card.basicText)}</span></div>

        <div className="gqa-powered" style={{ background: meta.poweredBg }}>
          <div className={`gqa-loot ${meta.lootClass}`} title={meta.lootTitle}>
            <Icon id={meta.lootId} />
            <span>{meta.lootName}</span>
          </div>
          <div className="gqa-ptext">{richText(card.poweredText)}</div>
        </div>

        {packet && (
          <div className="gqa-foot" title={`${packet.name} packet`}>
            <Icon id={packet.glyph} />
            <span>{packet.name}</span>
          </div>
        )}

      </div>
    </div>
  )
}

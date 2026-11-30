import { DECK_NAME, type DeckKind } from './deckMeta'

const INK = '#2b1d12'
const CARD = { citizens: ['#8a6a35', '#5c4524'], hollows: ['#5b3a6e', '#3a2447'], beasts: ['#8e2318', '#5c1710'], companions: ['#25466e', '#162b47'] } as const

/** What is printed on the front of each deck's card. All drawn on the same 40 x 52 canvas. */
const SYMBOL: Record<DeckKind, React.ReactNode> = {
  // A hooded face with a mask over the eyes: bandits and other folk.
  citizens: (
    <>
      <path d="M18 13c-6 0-9.5 5-9.5 11.5 0 3 1 6 2.5 8.5h14c1.5-2.5 2.5-5.5 2.5-8.5C27.5 18 24 13 18 13z" fill={INK} />
      <ellipse cx="18" cy="25" rx="5.5" ry="6.5" fill="#f1d9b0" />
      <rect x="12" y="22" width="12" height="3.6" rx="1.5" fill={INK} />
      <circle cx="15.2" cy="23.8" r="1" fill="#f7eed6" />
      <circle cx="20.8" cy="23.8" r="1" fill="#f7eed6" />
    </>
  ),
  // A skull with glowing eyes: ghosts, hollow armour and other weird, undead things.
  hollows: (
    <>
      <path d="M18 12.5c-5.8 0-9.5 4-9.5 9.5 0 3.2 1.3 5.4 3.2 6.9V34h12.6v-5.1c1.9-1.5 3.2-3.7 3.2-6.9 0-5.5-3.7-9.5-9.5-9.5z" fill="#e8e4d4" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="13.8" cy="22.8" r="4.2" fill="#9ef0c8" opacity=".35" />
      <circle cx="22.2" cy="22.8" r="4.2" fill="#9ef0c8" opacity=".35" />
      <ellipse cx="13.8" cy="22.8" rx="2.8" ry="3.2" fill="#120a1f" />
      <ellipse cx="22.2" cy="22.8" rx="2.8" ry="3.2" fill="#120a1f" />
      <circle cx="13.8" cy="23.2" r="1.3" fill="#9ef0c8" />
      <circle cx="22.2" cy="23.2" r="1.3" fill="#9ef0c8" />
      <path d="M18 26.6l-1.7 3.2h3.4z" fill="#120a1f" />
      <path d="M14.2 34v-3M16.1 34v-3M18 34v-3M19.9 34v-3M21.8 34v-3" stroke={INK} strokeWidth=".9" />
    </>
  ),
  // Thin, uneven claw scratches with a few stray scraps.
  beasts: (
    <g fill="none" stroke="#f7eed6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 15Q13 24 11.5 34" strokeWidth="1.3" />
      <path d="M15 11Q19.5 19 17.2 26.5L18.6 28Q17 34 19 42" strokeWidth="1" />
      <path d="M22 14Q25.5 21 24.3 30" strokeWidth="1.4" />
      <path d="M28 17Q30.5 23 29 30.5" strokeWidth=".9" />
      <path d="M12.5 38.5l1 3M26 36l-.6 3.2M21 33.5l.5 2" strokeWidth=".8" />
    </g>
  ),
  // A shield under the Command crown: hired with Command.
  companions: (
    <>
      <path d="M18 17.5l9 3v7.5c0 5.5-3.8 9.5-9 11.5-5.2-2-9-6-9-11.5V20.5z" fill="#e6c867" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M18 20.5l6.2 2.1v5.4c0 3.8-2.6 6.7-6.2 8.2-3.6-1.5-6.2-4.4-6.2-8.2v-5.4z" fill="#25466e" />
      <path d="M18 23.5v10M13.5 28h9" stroke="#e6c867" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M10.5 15.5l1-6.5 3.5 3.2L18 7l3 5.2L24.5 9l1 6.5z" fill="#e6c867" stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
    </>
  ),
}

/**
 * Each symbol is scaled down and moved so its middle sits on the middle of the front card (18, 26).
 * cx, cy is the middle of the drawing as authored above.
 */
const FIT: Record<DeckKind, { cx: number; cy: number; scale: number }> = {
  citizens: { cx: 18, cy: 23, scale: 0.85 },
  hollows: { cx: 18, cy: 23.25, scale: 0.85 },
  beasts: { cx: 19.5, cy: 26.5, scale: 0.72 },
  companions: { cx: 18, cy: 23.25, scale: 0.8 },
}

/** The drawing of a deck's cards on a 40 x 52 canvas, for placing inside another icon. */
export function DeckArt({ deck }: { deck: DeckKind }) {
  const [front, back] = CARD[deck]

  return (
    <>
      <rect x="9" y="5" width="28" height="40" rx="4" fill={back} stroke={INK} strokeWidth="1.5" transform="rotate(9 23 25)" />
      <rect x="4" y="6" width="28" height="40" rx="4" fill={front} stroke={INK} strokeWidth="1.5" />
      <rect x="7" y="9" width="22" height="34" rx="2" fill="none" stroke="#f7eed6" strokeWidth=".8" opacity=".6" />
      <g transform={`translate(18 26) scale(${FIT[deck].scale}) translate(${-FIT[deck].cx} ${-FIT[deck].cy})`}>{SYMBOL[deck]}</g>
    </>
  )
}

/** The card icon for a deck: two stacked cards, the front one showing the deck's symbol. */
export default function DeckIcon({ deck, className }: { deck: DeckKind; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 52" role="img" aria-label={`${DECK_NAME[deck]} deck`}>
      <title>{`${DECK_NAME[deck]} deck`}</title>
      <DeckArt deck={deck} />
    </svg>
  )
}

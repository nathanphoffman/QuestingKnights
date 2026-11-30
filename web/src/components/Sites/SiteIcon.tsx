import { DeckArt } from './DeckIcon'

export type Site = 'town' | 'village' | 'castle' | 'witch-tower'

const INK = '#2b1d12'

const Num = ({ n, x = 35 }: { n: number; x?: number }) => (
  <text x={x} y="26" fontSize="22" fontWeight="700" fontFamily="'EB Garamond', Georgia, serif" fill={INK}>{n}</text>
)

const Arrow = () => <path d="M20 16h10m-4-4.5 4.5 4.5-4.5 4.5" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

/** Hiring: the Command crown, an arrow, the Companions deck card, and how many companions can be hired. */
const Hire = ({ n }: { n: number }) => (
  <>
    <use href="#a-command" x="0" y="8" width="16" height="16" />
    <path d="M18 16h8m-3.5-3.5 3.5 3.5-3.5 3.5" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <g transform="translate(28 4.5) scale(0.5)"><DeckArt deck="companions" /></g>
    <Num n={n} x={49} />
  </>
)

/**
 * The icons for sites that have a rule. Drawn 32 tall, 48 wide (60 for hiring).
 * Town: a goblet and the 2 Recover it gives. Village and Castle: the Command crown, an arrow,
 * and how many companion cards can be hired. Witch Tower: 2 Hollows cards, an arrow, and an artifact.
 */
const ICON: Record<Site, { label: string; width: number; art: React.ReactNode }> = {
  town: {
    label: 'Town: 2 Recover',
    width: 48,
    art: (
      <>
        <use href="#a-recover" x="3" y="3" width="27" height="27" />
        <Num n={2} />
      </>
    ),
  },
  village: {
    label: 'Village: hire 1 companion',
    width: 60,
    art: <Hire n={1} />,
  },
  castle: {
    label: 'Castle: hire 3 companions',
    width: 60,
    art: <Hire n={3} />,
  },
  'witch-tower': {
    label: 'Witch Tower: draw 2 Hollows cards, then an artifact',
    width: 48,
    art: (
      <>
        {/* Two cards from the Hollows deck: purple cards, the front one with a little skull. */}
        <g stroke={INK} strokeWidth="1.2" strokeLinejoin="round">
          <rect x="2" y="8" width="10" height="15" rx="1.8" fill="#3a2447" transform="rotate(-12 7 15.5)" />
          <rect x="8" y="8" width="10" height="15" rx="1.8" fill="#5b3a6e" transform="rotate(10 13 15.5)" />
        </g>
        <g transform="rotate(10 13 15.5)">
          <ellipse cx="13" cy="14.5" rx="3.2" ry="3.4" fill="#e8e4d4" />
          <rect x="11.8" y="16.6" width="2.4" height="1.8" fill="#e8e4d4" />
          <circle cx="11.9" cy="14.2" r="0.9" fill="#9ef0c8" />
          <circle cx="14.1" cy="14.2" r="0.9" fill="#9ef0c8" />
        </g>
        <Arrow />
        {/* The artifact is the Relic symbol from the monster cards: a purple roundel with the reliquary glyph. */}
        <circle cx="39.5" cy="16" r="8.5" fill="#5b3a6e" stroke={INK} strokeWidth="1.2" />
        <use href="#gq-relic" x="34" y="10.5" width="11" height="11" fill="#f7eed6" />
      </>
    ),
  },
}

export default function SiteIcon({ site, className }: { site: Site; className?: string }) {
  const { label, width, art } = ICON[site]

  return (
    // Every icon is drawn at the same scale, so a wider one is simply wider.
    <svg className={className} viewBox={`0 0 ${width} 32`} style={{ width: width * 1.2 }} fill={INK} role="img" aria-label={label}>
      <title>{label}</title>
      {art}
    </svg>
  )
}

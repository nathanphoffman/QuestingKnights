// The icon library from the card design. Render <GlyphSprite /> once near the app root,
// then draw any icon with <Glyph name="sword" />.
const GLYPHS: Record<string, { viewBox: string; d: string }> = {
  boot: { viewBox: '0 0 20 20', d: 'M6 1h5v10l6 3v4H3v-3l3-2z' },
  sword: { viewBox: '0 0 20 20', d: 'M9 1h2v12h3v2h-3v4H9v-4H6v-2h3z' },
  shield: { viewBox: '0 0 20 20', d: 'M10 1l8 3v5c0 5-4 9-8 10C6 18 2 14 2 9V4z' },
  crown: { viewBox: '0 0 20 20', d: 'M2 15l1-10 4 4 3-6 3 6 4-4 1 10z' },
  chalice: { viewBox: '0 0 20 20', d: 'M4 2h12c0 5-2 8-5 8v5h3v3H6v-3h3v-5C6 10 4 7 4 2z' },
  blood: { viewBox: '0 0 20 20', d: 'M10 1C10 1 3 10 3 13a7 7 0 0014 0c0-3-7-12-7-12z' },
  scar: { viewBox: '0 0 20 20', d: 'M2 4l2-2 14 14-2 2zM16 2l2 2L4 18l-2-2z' },
  laurel: {
    viewBox: '0 0 20 20',
    d: 'M10 18C4 16 2 10 3 3c1 5 3 8 7 9 4-1 6-4 7-9 1 7-1 13-7 15zM5 6l2 1-1 2zM15 6l-2 1 1 2zM6 11l2 1-1 2zM14 11l-2 1 1 2z',
  },
  armour: { viewBox: '0 0 20 20', d: 'M4 2h12l2 4-2 2v8l-6 3-6-3V8L2 6zM9 5v11h2V5z' },
  leaf: { viewBox: '0 0 20 20', d: 'M3 17C3 8 8 3 18 2c0 10-5 15-14 15l-1 2-1-1 1-1zm2-1c3-4 6-7 10-11-4 2-7 6-10 11z' },
  talon: { viewBox: '0 0 20 20', d: 'M4 18C4 9 9 3 17 2c-4 3-6 7-6 11 0 3-2 5-7 5z' },
  pebble: { viewBox: '0 0 20 20', d: 'M2 11a8 6 0 1016 0 8 6 0 10-16 0z' },
  coin: { viewBox: '0 0 20 20', d: 'M10 2a8 8 0 110 16 8 8 0 010-16zm0 3a5 5 0 100 10 5 5 0 000-10z' },
  droplet: { viewBox: '0 0 20 20', d: 'M10 2l5 8a5 5 0 11-10 0z' },
  flame: { viewBox: '0 0 20 20', d: 'M10 1c1 4 6 6 6 11a6 6 0 01-12 0c0-3 2-4 3-7 1 2 1 4 3 4 0-3-1-5 0-8z' },
  fist: { viewBox: '0 0 20 20', d: 'M5 6h3V4h3v2h2V5h3v2h1v7l-3 4H7l-3-3V9h2V7z' },
  ice: {
    viewBox: '0 0 20 20',
    d: 'M9 1h2v4l2-2 1 1-3 3v2h2l3-3 1 1-2 2h4v2h-4l2 2-1 1-3-3h-2v2l3 3-1 1-2-2v4H9v-4l-2 2-1-1 3-3v-2H7l-3 3-1-1 2-2H1V9h4L3 7l1-1 3 3h2V7L6 4l1-1 2 2z',
  },
  relic: { viewBox: '0 0 20 20', d: 'M3 9l7-6 7 6v9H3zm6 2v5h2v-5h2V9h-2V7H9v2H7v2z' },
  retreat: { viewBox: '0 0 20 20', d: 'M18 9H8V4L1 10l7 6v-5h10z' },
  flee: { viewBox: '0 0 20 20', d: 'M2 9h10V4l7 6-7 6v-5H2z' },
  hound: {
    viewBox: '0 0 24 12',
    d: 'M1 6l3-2 3 1h9l3-3 2 0 2 2-2 1-1 2-2 1 1 3h-1l-2-3-6 0-2 3H7l1-3-3-1-2 2H2l1-3z',
  },
}

export type GlyphName = keyof typeof GLYPHS

export default function GlyphSprite() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      {Object.entries(GLYPHS).map(([name, g]) => (
        <symbol key={name} id={`gq-${name}`} viewBox={g.viewBox}>
          <path d={g.d} />
        </symbol>
      ))}
    </svg>
  )
}

import type { GlyphName } from './GlyphSprite'

export default function Glyph({ name }: { name: GlyphName }) {
  return (
    <svg aria-hidden="true">
      <use href={`#gq-${name}`} />
    </svg>
  )
}

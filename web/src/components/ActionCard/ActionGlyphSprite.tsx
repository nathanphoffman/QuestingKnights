import { ACTION_SPRITE } from './actionSprite'

/** Render once near the app root. Cards draw from it with <use href="#a-boot" />. */
export default function ActionGlyphSprite() {
  return (
    <svg
      width="0"
      height="0"
      style={{ position: 'absolute' }}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: ACTION_SPRITE }}
    />
  )
}

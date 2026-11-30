/** Which emblem (a symbol id from the shared sprites) stands for each hero. */
export const HERO_EMBLEM: Record<string, string> = {
  arthur: 'gq-crown',
  lancelot: 'a-attack',
  gawain: 'a-block',
  galahad: 'gq-renown',
  merlin: 'gq-coin',
  tristan: 'a-harp',
  guinevere: 'gq-chalice',
  isolde: 'a-swallow',
  nimue: 'gq-droplet',
  elaine: 'gq-relic',
  lynette: 'gq-boot',
  enid: 'gq-armour',
}

/** One colour per player seat, used on the hero cards they take and in the fellowship list. */
export const SEAT_COLOURS = ['#25466e', '#8e2318', '#3d5e33', '#6b4a8e', '#b3641a', '#2f7a7a']

export const seatColour = (seat: number) => SEAT_COLOURS[seat % SEAT_COLOURS.length]

export const HERO_NAME: Record<string, string> = {
  arthur: 'Arthur', lancelot: 'Lancelot', gawain: 'Gawain', galahad: 'Galahad', merlin: 'Merlin', tristan: 'Tristan',
  guinevere: 'Guinevere', isolde: 'Isolde', nimue: 'Nimue', elaine: 'Elaine', lynette: 'Lynette', enid: 'Enid',
}

/**
 * Each hero's colours, used on their select card and on every card of their packet.
 * fig = frame and title, lt = frame highlight, mt = trim, wash = inner tint.
 * Tristan (green) and Isolde (murrey) come from the original card designs; the rest follow heraldic colours.
 */
export const HERO_PALETTE: Record<string, { fig: string; lt: string; mt: string; wash: string }> = {
  tristan:   { fig: '#2f5130', lt: '#5d8a4f', mt: '#e6c867', wash: '#e3e6cc' }, // forest green and gold
  isolde:    { fig: '#6e2a4d', lt: '#a35a80', mt: '#d9dde3', wash: '#ecdbe2' }, // murrey and silver
  arthur:    { fig: '#1f3a73', lt: '#4f72b8', mt: '#e6c867', wash: '#dfe6f3' }, // azure and gold
  lancelot:  { fig: '#8e1f1f', lt: '#c4524d', mt: '#d9dde3', wash: '#f1dcdc' }, // crimson and silver
  gawain:    { fig: '#b4530c', lt: '#e0902f', mt: '#f3d27a', wash: '#f7e4c4' }, // sun orange
  galahad:   { fig: '#5b6573', lt: '#aab3c2', mt: '#eef1f6', wash: '#eef0f4' }, // silver-white
  merlin:    { fig: '#3b2f7a', lt: '#7a6cc4', mt: '#c9b8ff', wash: '#e4e0f3' }, // indigo
  guinevere: { fig: '#7d6a12', lt: '#c9ad34', mt: '#f6ebcf', wash: '#f2ebc6' }, // old gold
  nimue:     { fig: '#1f6f78', lt: '#4fa3ad', mt: '#cfe9ec', wash: '#d8ecee' }, // lake teal
  elaine:    { fig: '#4f6f8f', lt: '#8fb0cc', mt: '#e8eef3', wash: '#e2ebf2' }, // mirror silver-blue
  lynette:   { fig: '#6b7f1f', lt: '#a3b84a', mt: '#f1e8a8', wash: '#eaefcb' }, // moss
  enid:      { fig: '#7a3f1f', lt: '#b8744a', mt: '#ecd9b8', wash: '#efe0cf' }, // russet
}

/** CSS variables that recolour a card frame to a hero's palette. */
export function paletteStyle(slug: string | null | undefined): React.CSSProperties | undefined {
  const colours = slug ? HERO_PALETTE[slug] : undefined

  return colours
    ? ({ '--fig': colours.fig, '--fig-lt': colours.lt, '--fig-mt': colours.mt, '--fig-wash': colours.wash } as React.CSSProperties)
    : undefined
}

/** The little icons shown on a hero's select card for what they are good at. Same colours as the card types. */
export const SKILLS: Record<string, { label: string; glyph: string; colour: string }> = {
  move: { label: 'Move', glyph: 'a-boot', colour: '#3f7a32' },
  attack: { label: 'Attack', glyph: 'a-attack', colour: '#a3171f' },
  block: { label: 'Block', glyph: 'a-block', colour: '#7c8189' },
  command: { label: 'Command', glyph: 'a-command', colour: '#b3861a' },
  recover: { label: 'Recover', glyph: 'a-recover', colour: '#2f6db3' },
  renown: { label: 'Renown', glyph: 'gq-renown', colour: '#3d5e33' },
  loot: { label: 'Loot', glyph: 'gq-coin', colour: '#6b4a1c' },
  draw: { label: 'Draw cards', glyph: 'a-side', colour: '#7a5a17' },
  foresight: { label: 'Foresight', glyph: 'gq-relic', colour: '#5b3a6e' },
  elemental: { label: 'Elemental', glyph: 'gq-ice', colour: '#4f7fa8' },
  endurance: { label: 'Endurance', glyph: 'gq-armour', colour: '#25466e' },
  wounds: { label: 'Bears wounds', glyph: 'a-blood', colour: '#8e2318' },
}

export const HERO_SKILLS: Record<string, string[]> = {
  arthur: ['command'],
  lancelot: ['attack'],
  gawain: ['block'],
  galahad: ['renown'],
  merlin: ['loot', 'draw'],
  tristan: ['move', 'attack'],
  guinevere: ['command'],
  isolde: ['recover'],
  nimue: ['attack', 'elemental'],
  elaine: ['foresight'],
  lynette: ['move'],
  enid: ['endurance', 'wounds'],
}

/** Who has a hero in the lobby: me, another player, or nobody. */
export const STATUS = { MINE: 'mine', TAKEN: 'taken', FREE: 'free' } as const

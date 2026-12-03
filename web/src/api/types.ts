export type ElementType = 'physical' | 'fire' | 'ice'

export interface StatModifier {
  type: ElementType
  value: number
}

export interface CardKeyword {
  name: string
  rules: string
}

export interface MonsterCardData {
  deck?: 'citizens' | 'hollows' | 'beasts'
  id: number
  slug: string
  name: string
  artKey: string
  site: string
  flavour: string
  armour: number
  armourMods: StatModifier[]
  attack: number
  attackMods: StatModifier[]
  renown: number
  loot: number
  relics: number
  fleeRenownLoss: number
  keywords: CardKeyword[]
}

export interface User {
  id: string
  userName: string
  email: string
}

export type ActionType = 'move' | 'attack' | 'block' | 'command' | 'recover'

export interface CardEffect {
  type: ActionType
  value: number
  /** Only matters for Attack and Block. */
  element?: ElementType
}

export interface ActionCardData {
  /** Tells copies of the same card apart on screen. Missing on the first copy, which goes by its slug. */
  key?: string
  id: number
  slug: string
  name: string
  /** Slug of the hero whose packet this card belongs to, or null (e.g. Wound). */
  packet: string | null
  variant: 'standard' | 'ultimate' | 'wound' | 'companion' | 'artifact'
  effects: CardEffect[]
  /** Use {blood} / {scar} for icons and *word* for italics. */
  basicText: string
  poweredText: string
  canPlaySideways: boolean
}

/** My cards: the hand, how many are left to draw, and the discard pile (oldest first). */
export interface HandState {
  cards: ActionCardData[]
  drawCount: number
  discard: ActionCardData[]
  companions?: CompanionData[]
}

export interface CompanionData {
  card: ActionCardData
  /** Command needed to hire. */
  cost: number
  /** False once used on this map. */
  ready: boolean
}

export interface PlayerState {
  userId: string
  userName: string
  isMe: boolean
  /** Join order, 0-based. Used to give each player a colour. */
  seat: number
  heroes: string[]
  ready: boolean
  /** Where each hero's knight stands: 0 is the start tile, 1 the first board tile. */
  positions: Record<string, number>
  /** How much of each Loot this player carries. */
  resources: Record<LootKind, number>
  renown?: number
}

export interface HeroState {
  slug: string
  name: string
  gender: string
  epithet: string
  focus: string
  /** User id of the player who chose this hero, or null if free. */
  takenBy: string | null
}

export type LootKind = 'albion' | 'camlann' | 'celyddon' | 'camelot' | 'avalon'

export interface BiomeData {
  key: string
  name: string
  tier: 'easy' | 'middling' | 'ultra'
  primary: LootKind
  secondary: LootKind
}

/** What a board tile holds: a free resource (primary or secondary Loot of its biome) or a site. */
export type TileContent =
  | 'primary' | 'secondary'
  | 'town' | 'village' | 'castle' | 'witch-tower'
  | 'citizens' | 'hollows' | 'beasts'

export interface BoardTileData {
  biome: BiomeData
  content: TileContent
  /** Move needed to go onto this tile. */
  cost: number
  /** The random resource token waiting here for the first knight to land, or null once it has been taken. */
  token: LootKind | null
}

/** One tile of the path map: a biome and the one that follows it. */
export interface PathTileData {
  from: BiomeData
  to: BiomeData
}

/** Whose knight has the turn, and where the turn is: 'move' (paying for a move or wandering), 'recover' (play Recover cards to draw or remove wounds, or skip) or 'discard' (discard any cards, then end the turn). */
export interface TurnState {
  userId: string
  hero: string
  phase: 'move' | 'block' | 'attack' | 'event' | 'town' | 'hire' | 'recover' | 'discard'
}

export interface EventOutcome {
  renown: number
  loot: number
  wounds: number
}

export interface QuestEventData {
  slug: string
  name: string
  text: string
  options: { type: ActionType; needed: number }[]
  reward: EventOutcome
  penalty: EventOutcome
}

export interface GameState {
  id: string
  status: 'lobby' | 'started' | 'finished'
  joined: boolean
  myUserId: string
  maxPlayers: number
  canStart: boolean
  players: PlayerState[]
  characters: HeroState[]
  /** The Quest's route as overlapping pairs of biomes. Empty until the game starts. */
  path: PathTileData[]
  /** The board tiles, left to right: the Quest's first two biomes, shuffled, then trimmed (1 random, plus 2 per empty seat, minimum 4 left). */
  board: BoardTileData[]
  /** The knight that has the turn, or null before the game starts or once every knight has reached the end. */
  turn: TurnState | null
  /** The monster being fought, in the block and attack phases. */
  fight?: MonsterCardData | null
  /** Companions on offer in the hire phase. */
  offer?: CompanionData[]
  /** The run-in with the locals, in the event phase. */
  event?: QuestEventData | null
}

/** What a confirmed move did: the new game and hand, and the Loot the knight collected. */
export interface MoveResult {
  game: GameState
  hand: HandState
  gained: LootKind[]
  /** What a Block or Attack did. */
  report?: string | null
}

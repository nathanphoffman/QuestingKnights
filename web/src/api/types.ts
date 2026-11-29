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

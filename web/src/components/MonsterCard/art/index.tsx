import type { ComponentType } from 'react'
import RedDragonArt from './RedDragonArt'

// Each monster's illustration is a React component, looked up by the card's `artKey`.
export const ART: Record<string, ComponentType<{ uid: string }>> = {
  'red-dragon': RedDragonArt,
}

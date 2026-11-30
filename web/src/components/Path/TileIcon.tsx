import type { BoardTileData } from '../../api/types'
import LootIcon from '../Loot/LootIcon'
import DeckIcon from '../Sites/DeckIcon'
import SiteIcon from '../Sites/SiteIcon'

/** The single icon a board tile shows: a resource's Loot, a fight's deck, or a site's symbol. */
export default function TileIcon({ tile }: { tile: BoardTileData }) {
  const { biome, content } = tile

  switch (content) {
    case 'primary':
      return <LootIcon loot={biome.primary} className="tile-icon tile-icon-loot" />

    case 'secondary':
      return <LootIcon loot={biome.secondary} className="tile-icon tile-icon-loot" />

    case 'citizens':
    case 'hollows':
    case 'beasts':
      return <DeckIcon deck={content} className="tile-icon tile-icon-deck" />

    default:
      return <SiteIcon site={content} className="tile-icon tile-icon-site" />
  }
}

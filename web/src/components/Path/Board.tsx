import type { BoardTileData, PlayerState } from '../../api/types'
import { HERO_NAME, seatColour } from '../Character/heroMeta'
import LootIcon from '../Loot/LootIcon'
import { LOOT } from '../Loot/lootMeta'
import BiomeArt from './BiomeArt'
import GreatDeeds from './GreatDeeds'
import Meeple from './Meeple'
import TileIcon from './TileIcon'
import './board.css'

interface Pawn {
  hero: string
  key: string
  colour: string
  label: string
  mine: boolean
  position: number
}

/** The board tile under a screen point, as its position (1 is the first board tile), or null. */
function tileAt(x: number, y: number): number | null {
  for (const el of document.elementsFromPoint?.(x, y) ?? []) {
    const tile = el.closest('[data-tile]')
    if (tile) return Number(tile.getAttribute('data-tile'))
  }
  return null
}

/** A tile's knights. Only your knight that moves next can be picked up and dropped on a tile; the one that moves next glows. */
function Pawns({ pawns, onDrop, turnHero, className }: { pawns: Pawn[]; onDrop?: (hero: string, tile: number) => boolean; turnHero?: string; className: string }) {
  return (
    <div className={className}>
      {pawns.map((p) => (
        <Meeple
          key={p.key}
          colour={p.colour}
          label={p.label}
          draggable={!onDrop || (p.mine && p.hero === turnHero)}
          active={p.hero === turnHero}
          onRelease={(x, y) => {
            const tile = tileAt(x, y)
            return tile !== null && !!onDrop?.(p.hero, tile)
          }}
        />
      ))}
    </div>
  )
}

/** The first tile: a campfire, with the knights that have not moved yet. */
function StartTile({ pawns, onDrop, turnHero }: { pawns: Pawn[]; onDrop?: (hero: string, tile: number) => boolean; turnHero?: string }) {
  return (
    <li className="board-slot board-slot-wide" aria-label="Start">
      <div className="path-half board-tile start-tile">
        <BiomeArt biomeKey="start" />
        <Pawns pawns={pawns} onDrop={onDrop} turnHero={turnHero} className="start-meeples" />
      </div>
    </li>
  )
}

/** The last tile: the castle where the Quest ends. Once everyone arrives, the team picks who does which Great Deed. */
function EndTile({ day }: { day: number }) {
  return (
    <li className="board-slot board-slot-wide" aria-label="Great Deed">
      <div className="path-half board-tile end-tile">
        <BiomeArt biomeKey="end" />
        <GreatDeeds day={day} />
      </div>
    </li>
  )
}

interface BoardProps {
  tiles: BoardTileData[]
  players?: PlayerState[]
  /** How far along the Quest the fellowship is. It is always 1 for now. */
  day?: number
  /** Knights to show somewhere other than where the server has them (a knight placed but not yet confirmed). 0 is the start tile, 1 the first board tile. */
  positions?: Record<string, number>
  /** For each board tile, whether the Move played can reach it. Tiles that can't are greyed out. Leave out to show every tile normally. */
  reach?: boolean[]
  /** Called when one of your knights is dropped on a board tile. Return true to keep it there. */
  onPawnDrop?: (hero: string, tile: number) => boolean
  /** The knight that is placed but not yet confirmed. */
  pendingHero?: string
  /** The knight that moves next: the one furthest back. */
  turnHero?: string
}

/** The game board: a start tile, then tiles from the first two biomes of the Quest in random order, then the ending tile. */
export default function Board({ tiles, players = [], day = 1, positions = {}, reach, onPawnDrop, pendingHero, turnHero }: BoardProps) {
  const pawns: Pawn[] = players.flatMap((p) =>
    p.heroes.map((hero) => ({
      hero,
      key: `${p.userId}-${hero}`,
      colour: seatColour(p.seat),
      label: `${p.userName}: ${HERO_NAME[hero] ?? hero}`,
      mine: p.isMe,
      position: positions[hero] ?? p.positions?.[hero] ?? 0,
    })),
  )
  const at = (position: number) => pawns.filter((p) => p.position === position)

  return (
    <main className="board-area">
      {tiles.length === 0 ? (
        <p className="board-empty">The table awaits...</p>
      ) : (
        <ol className="board" aria-label="The board">
          <StartTile pawns={at(0)} onDrop={onPawnDrop} turnHero={turnHero} />
          {tiles.map((tile, i) => {
            const here = at(i + 1)
            const state = reach === undefined ? '' : reach[i] ? ' reach' : ' dim'
            return (
              <li key={i} className={`board-slot${state}`} data-tile={i + 1} aria-label={`${tile.biome.name}: ${tile.content}`}>
                <div className={`path-half board-tile${here.some((p) => p.hero === pendingHero) ? ' pending' : ''}`} data-tier={tile.biome.tier}>
                  <BiomeArt biomeKey={tile.biome.key} />
                  {tile.token && (
                    <span className="tile-token" title={`Random resource token: ${LOOT[tile.token].name}`}>
                      <LootIcon loot={tile.token} className="tile-token-icon" />
                    </span>
                  )}
                  <span className="tile-cost" role="img" aria-label={`Move cost ${tile.cost}`} title={`Move cost ${tile.cost}`}>{tile.cost}</span>
                  {here.length > 0 && <Pawns pawns={here} onDrop={onPawnDrop} turnHero={turnHero} className="tile-pawns" />}
                  <span className="tile-disc"><TileIcon tile={tile} /></span>
                </div>
              </li>
            )
          })}
          <EndTile day={day} />
        </ol>
      )}
    </main>
  )
}

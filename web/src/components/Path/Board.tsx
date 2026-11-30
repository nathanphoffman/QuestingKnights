import type { BoardTileData, PlayerState } from '../../api/types'
import type { TileStates } from '../../game/movement'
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
interface PawnProps {
  /** Which knights can be picked up right now. */
  canMove: (pawn: Pawn) => boolean
  onDrop?: (hero: string, tile: number) => boolean
  /** The knight that has the turn, which glows. */
  glowHero?: string
}

function Pawns({ pawns, canMove, onDrop, glowHero, className }: PawnProps & { pawns: Pawn[]; className: string }) {
  return (
    <div className={className}>
      {pawns.map((p) => (
        <Meeple
          key={p.key}
          colour={p.colour}
          label={p.label}
          draggable={canMove(p)}
          active={p.hero === glowHero}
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
function StartTile({ pawns, ...rest }: PawnProps & { pawns: Pawn[] }) {
  return (
    <li className="board-slot board-slot-wide" aria-label="Start">
      <div className="path-half board-tile start-tile">
        <BiomeArt biomeKey="start" />
        <Pawns pawns={pawns} {...rest} className="start-meeples" />
      </div>
    </li>
  )
}

/** The last tile: the castle where the Quest ends. Free to move onto from anywhere. Once everyone arrives, the team picks who does which Great Deed. */
function EndTile({ day, position, pawns, state, ...rest }: PawnProps & { day: number; position: number; pawns: Pawn[]; state: string }) {
  return (
    <li className={`board-slot board-slot-wide${state}`} aria-label="Great Deed" data-tile={position}>
      <div className="path-half board-tile end-tile">
        <BiomeArt biomeKey="end" />
        {pawns.length > 0 && <Pawns pawns={pawns} {...rest} className="end-pawns" />}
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
  /** What each tile offers the knight to move: paid for with the cards played (lit gold), a wander (lit white), or out of reach (greyed). Leave out to show every tile normally. */
  states?: TileStates
  /** Called when one of your knights is dropped on a board tile. Return true to keep it there. */
  onPawnDrop?: (hero: string, tile: number) => boolean
  /** The knight that is placed but not yet confirmed. */
  pendingHero?: string
  /** The knight that moves next: the one furthest back. */
  turnHero?: string
  /** True until you have chosen how to move (played cards or chosen Wander): no knight can be picked up. */
  locked?: boolean
}

/** The game board: a start tile, then tiles from the first two biomes of the Quest in random order, then the ending tile. */
export default function Board({ tiles, players = [], day = 1, positions = {}, states, onPawnDrop, pendingHero, turnHero, locked = false }: BoardProps) {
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

  // With no drop handler every knight can be picked up and just slides back. With one, only your knight that moves next can, and not while locked.
  const pawnProps: PawnProps = {
    canMove: (p) => !onPawnDrop || (!locked && p.mine && p.hero === turnHero),
    onDrop: onPawnDrop,
    glowHero: turnHero,
  }

  const at = (position: number) => pawns.filter((p) => p.position === position)

  return (
    <main className="board-area">
      {tiles.length === 0 ? (
        <p className="board-empty">The table awaits...</p>
      ) : (
        <ol className="board" aria-label="The board">
          <StartTile pawns={at(0)} {...pawnProps} />
          {tiles.map((tile, i) => {
            const here = at(i + 1)
            const state = states === undefined ? '' : states.tiles[i] === 'pay' ? ' reach' : states.tiles[i] === 'free' ? ' free' : ' dim'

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
                  {here.length > 0 && <Pawns pawns={here} {...pawnProps} className="tile-pawns" />}
                  <span className="tile-disc"><TileIcon tile={tile} /></span>
                </div>
              </li>
            )
          })}

          <EndTile
            day={day}
            position={tiles.length + 1}
            pawns={at(tiles.length + 1)}
            state={states === undefined ? '' : states.end === 'free' ? ' free' : ' dim'}
            {...pawnProps}
          />
        </ol>
      )}

    </main>
  )
}

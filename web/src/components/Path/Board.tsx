import type { BiomeData, PlayerState } from '../../api/types'
import { HERO_NAME, seatColour } from '../Character/heroMeta'
import BiomeArt from './BiomeArt'
import BiomeFace from './BiomeFace'
import GreatDeeds from './GreatDeeds'
import Meeple from './Meeple'
import './board.css'

/** The first tile: a campfire, with two knights (one per hero) for every player waiting on it. */
function StartTile({ players }: { players: PlayerState[] }) {
  return (
    <li className="board-slot board-slot-wide" aria-label="Start">
      <div className="path-half board-tile start-tile">
        <BiomeArt biomeKey="start" />
        <div className="start-meeples">
          {players.flatMap((p) =>
            p.heroes.map((hero) => (
              <Meeple key={`${p.userId}-${hero}`} colour={seatColour(p.seat)} label={`${p.userName}: ${HERO_NAME[hero] ?? hero}`} />
            )),
          )}
        </div>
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

/** The game board: a start tile, then the first two biomes of the Quest, 5 tiles each in random order with one removed, left to right. */
/** `day` is how far along the Quest the fellowship is. It is always 1 for now. */
export default function Board({ tiles, players = [], day = 1 }: { tiles: BiomeData[]; players?: PlayerState[]; day?: number }) {
  return (
    <main className="board-area">
      {tiles.length === 0 ? (
        <p className="board-empty">The table awaits...</p>
      ) : (
        <ol className="board" aria-label="The board">
          <StartTile players={players} />
          {tiles.map((biome, i) => (
            <li key={i} className="board-slot" aria-label={biome.name}>
              <BiomeFace biome={biome} className="board-tile" />
            </li>
          ))}
          <EndTile day={day} />
        </ol>
      )}
    </main>
  )
}

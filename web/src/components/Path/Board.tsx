import type { BiomeData } from '../../api/types'
import BiomeFace from './BiomeFace'
import './board.css'

/** The game board: the first two biomes of the Quest, 6 tiles each in random order, read left to right. */
export default function Board({ tiles }: { tiles: BiomeData[] }) {
  return (
    <main className="board-area">
      {tiles.length === 0 ? (
        <p className="board-empty">The table awaits...</p>
      ) : (
        <ol className="board" aria-label="The board">
          {tiles.map((biome, i) => (
            <li key={i} className="board-slot" aria-label={biome.name}>
              <BiomeFace biome={biome} className="board-tile" />
            </li>
          ))}
        </ol>
      )}
    </main>
  )
}

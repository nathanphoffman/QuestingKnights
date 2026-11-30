import { Fragment } from 'react'
import type { PathTileData } from '../../api/types'
import BiomeFace from './BiomeFace'
import './pathMap.css'

/** The Quest ahead: one tile per pair of neighbouring biomes, with an arrow between tiles. */
export default function PathMap({ path }: { path: PathTileData[] }) {
  if (path.length === 0) return null

  return (
    <nav className="path-map" aria-label="The Quest ahead">
      {path.map((tile, index) => (
        <Fragment key={`${tile.from.key}-${tile.to.key}`}>
          {index > 0 && <span className="path-arrow" aria-hidden="true">→</span>}
          <div className="path-tile" aria-label={`${tile.from.name} and ${tile.to.name}`}>
            <BiomeFace biome={tile.from} />
            <BiomeFace biome={tile.to} />
          </div>
        </Fragment>
      ))}

    </nav>
  )
}

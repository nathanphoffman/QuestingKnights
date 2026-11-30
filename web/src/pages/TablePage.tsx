import { useRef, useState } from 'react'
import { Alert, AppBar, Box, Button, CircularProgress, Toolbar, Typography } from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { endGame, errorMessage, fetchHand, logout, moveKnight } from '../api/client'
import type { GameState, MoveResult } from '../api/types'
import { LOOT } from '../components/Loot/lootMeta'
import { meKey, useMe } from '../auth/useMe'
import DeckPiles from '../components/DeckPiles'
import Hand from '../components/Hand'
import Board from '../components/Path/Board'
import PathMap from '../components/Path/PathMap'
import PlayArea from '../components/PlayArea'
import ResourcePool from '../components/ResourcePool'
import { gameKey } from '../game/useGame'
import { useMoveTurn } from '../game/useMoveTurn'
import { TABLE_BACKGROUND } from '../theme'

export default function TablePage({ game }: { game: GameState }) {
  const queryClient = useQueryClient()
  const { data: user } = useMe()
  const hand = useQuery({
    queryKey: ['hand'],
    queryFn: fetchHand,
    // The hand is dealt once when the game starts; it only changes when the server says so.
    staleTime: Infinity,
  })

  const playBar = useRef<HTMLElement>(null)

  // Confirming a move sends it to the server. Move, then the Action (the knight collects the Loot on the tile),
  // then an automatic redraw: the server discards the cards played and draws the hand back up to 5.
  const [report, setReport] = useState<string>()
  const move = useMutation({
    mutationFn: (m: { hero: string; tile: number; slugs: string[] }) => moveKnight(m.hero, m.tile, m.slugs),
    onSuccess: (result: MoveResult, m) => {
      queryClient.setQueryData(gameKey, result.game)
      queryClient.setQueryData(['hand'], result.hand)
      const hero = result.game.characters.find((c) => c.slug === m.hero)?.name ?? m.hero
      setReport(result.gained.length ? `${hero} collected ${result.gained.map((l) => LOOT[l].name).join(' and ')}.` : `${hero} moved.`)
      turn.clear()
    },
  })

  const me = game.players.find((p) => p.isMe)
  // Only the knight furthest back moves, and only on its owner's turn.
  const myMover = game.turn && game.turn.userId === game.myUserId ? game.turn.hero : undefined
  const turn = useMoveTurn(hand.data?.cards, game.board, myMover, me?.positions ?? {}, (hero, tile, slugs) => {
    setReport(undefined)
    move.mutate({ hero, tile, slugs })
  })

  const heroName = (slug: string) => game.characters.find((c) => c.slug === slug)?.name ?? slug
  const whoseTurn = game.players.find((p) => p.userId === game.turn?.userId)?.userName
  const hint =
    move.isError ? errorMessage(move.error)
    : move.isPending ? 'Moving...'
    : !myMover ? `Waiting for ${whoseTurn}'s ${heroName(game.turn?.hero ?? '')} to move.`
    : turn.moveAvailable === 0 ? report ?? `${heroName(myMover)} is furthest back and moves next. Play Move cards to light up the tiles it can reach.`
    : !turn.pending ? `Drag ${heroName(myMover)} onto a lit tile.`
    : `${heroName(turn.pending.hero)} to ${game.board[turn.pending.to - 1].biome.name} costs ${turn.costOfPending} Move.`

  const signOut = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData(meKey, null)
      queryClient.removeQueries({ queryKey: ['hand'] })
      queryClient.removeQueries({ queryKey: gameKey })
    },
  })
  const end = useMutation({
    mutationFn: endGame,
    onSuccess: (g) => {
      queryClient.setQueryData(gameKey, g)
      queryClient.removeQueries({ queryKey: ['hand'] })
    },
  })

  const myHeroes = (game.players.find((p) => p.isMe)?.heroes ?? [])
    .map((slug) => game.characters.find((c) => c.slug === slug)?.name)
    .join(' & ')

  return (
    <Box
      sx={{
        height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden',
        background: TABLE_BACKGROUND,
      }}
    >
      <AppBar position="static" color="transparent" elevation={0} sx={{ borderBottom: '1px solid #b8892b' }}>
        <Toolbar sx={{ gap: 2 }}>
          <Typography variant="h5" sx={{ flexGrow: 1, fontFamily: "'UnifrakturMaguntia', serif" }}>
            Questing Knights
          </Typography>
          <Typography>{myHeroes}</Typography>
          <Typography sx={{ opacity: 0.7 }}>Sir {user?.userName}</Typography>
          <Button color="primary" variant="outlined" onClick={() => end.mutate()} disabled={end.isPending}>
            End game
          </Button>
          <Button color="primary" variant="outlined" onClick={() => signOut.mutate()}>
            Sign out
          </Button>
        </Toolbar>
      </AppBar>

      <PathMap path={game.path} />

      <Typography
        component="h2"
        sx={{
          flex: 'none', textAlign: 'center', mt: 1.5, fontFamily: "'UnifrakturMaguntia', serif", fontSize: { xs: 28, md: 40 },
          lineHeight: 1.1, color: 'primary.main', textShadow: '0 2px 8px rgba(0, 0, 0, .7)',
        }}
      >
        Play Move Cards to Make a Move
      </Typography>

      <Board
        tiles={game.board}
        players={game.players}
        positions={turn.placed}
        reach={turn.reach}
        onPawnDrop={turn.dropPawn}
        pendingHero={turn.pending?.hero}
        turnHero={game.turn?.hero}
      />

      {hand.data && (
        <PlayArea played={turn.played} areaRef={playBar} hint={hint} confirmEnabled={turn.pendingReady && !move.isPending} onTakeBack={turn.takeBack} onConfirm={turn.confirmMove} />
      )}

      {/* Everyone starts with no resources. Nothing gives or spends them yet. */}
      <ResourcePool resources={me?.resources} />

      {hand.isPending && <CircularProgress sx={{ alignSelf: 'center', mb: 4 }} />}
      {hand.isError && <Alert severity="error" sx={{ m: 2 }}>{errorMessage(hand.error)}</Alert>}
      {hand.data && <DeckPiles drawCount={hand.data.drawCount} discard={hand.data.discard} />}
      {hand.data && <Hand cards={turn.inHand} onPlay={turn.playCard} dropZone={playBar} />}
    </Box>
  )
}

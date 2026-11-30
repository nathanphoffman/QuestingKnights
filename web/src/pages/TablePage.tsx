import { useRef, useState } from 'react'
import { Alert, AppBar, Box, Button, CircularProgress, Toolbar, Typography } from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { endGame, endTurn, errorMessage, fetchHand, logout, moveKnight, recover } from '../api/client'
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

  // A turn: Move, then the Action (the knight collects what is on its tile), then Discard, then the redraw that ends it.
  // Confirming a move sends it to the server, which pays with the cards played and gives the Loot. Then you pick any
  // cards to discard and end the turn, and the server draws your hand back up to 5.
  const [report, setReport] = useState<string>()

  const finish = (result: MoveResult) => {
    queryClient.setQueryData(gameKey, result.game)
    queryClient.setQueryData(['hand'], result.hand)
    turn.clear()
  }

  const move = useMutation({
    mutationFn: (m: { hero: string; tile: number; slugs: string[] }) => moveKnight(m.hero, m.tile, m.slugs),
    onSuccess: (result: MoveResult, m) => {
      const hero = result.game.characters.find((c) => c.slug === m.hero)?.name ?? m.hero
      setReport(result.gained.length ? `${hero} collected ${result.gained.map((l) => LOOT[l].name).join(' and ')}.` : `${hero} moved.`)
      finish(result)
    },
  })

  const end = useMutation({ mutationFn: (slugs: string[]) => endTurn(slugs), onSuccess: finish })
  const recovering = useMutation({
    mutationFn: (r: { mode: 'draw' | 'wounds' | 'skip'; slugs: string[] }) => recover(r.slugs, r.mode),
    onSuccess: finish,
  })

  const me = game.players.find((p) => p.isMe)
  // The knight that has the turn, if it is mine.
  const myTurn = game.turn && game.turn.userId === game.myUserId ? { hero: game.turn.hero, phase: game.turn.phase } : undefined
  // Every board tile a knight is standing on blocks it for the others.
  const occupied = new Set(game.players.flatMap((p) => Object.values(p.positions)).filter((position) => position > 0 && position <= game.board.length))
  const turn = useMoveTurn(
    hand.data?.cards, game.board, myTurn, me?.positions ?? {}, occupied,
    (hero, tile, slugs) => { setReport(undefined); move.mutate({ hero, tile, slugs }) },
    (slugs) => end.mutate(slugs),
    (mode, slugs) => recovering.mutate({ mode, slugs }),
  )

  // Remove wounds is only possible when there is a wound to remove, in the hand or the discard pile.
  const hasWounds = [...(hand.data?.cards ?? []), ...(hand.data?.discard ?? [])].some((c) => c.variant === 'wound')

  const heroName = (slug: string) => game.characters.find((c) => c.slug === slug)?.name ?? slug
  const whoseTurn = game.players.find((p) => p.userId === game.turn?.userId)?.userName
  const placedTile = turn.pending ? game.board[turn.pending.to - 1] : undefined
  // No cards played and a tile placed that isn't the end tile: a wander, which gives up the tile's own resource and action.
  const isWander = !!turn.pending && turn.pending.to <= game.board.length && turn.wandering
  const hint =
    move.isError ? errorMessage(move.error)
    : end.isError ? errorMessage(end.error)
    : recovering.isError ? errorMessage(recovering.error)
    : move.isPending || end.isPending || recovering.isPending ? 'Working...'
    : !game.turn ? 'Every knight has reached the end.'
    : !myTurn ? `Waiting for ${whoseTurn}'s ${heroName(game.turn.hero)} to ${game.turn.phase === 'move' ? 'move' : 'finish their turn'}.`
    : myTurn.phase === 'recover' ? `${report ?? ''} Drag Recover cards into the bar, then Draw that many cards or Remove that many wounds. Or skip.`.trim()
    : myTurn.phase === 'discard' ? `${report ?? ''} Drag any cards you want to discard into the bar, then end your turn.`.trim()
    : turn.pending && turn.pending.to > game.board.length ? `${heroName(turn.pending.hero)} goes to the end tile for free. Your deck is reshuffled.`
    : isWander && placedTile ? `Wander: ${heroName(turn.pending!.hero)} goes to ${placedTile.biome.name} for free, but takes only the random token there. No tile resource and no tile action. Play Move cards instead to take those.`
    : turn.pending && placedTile ? `${heroName(turn.pending.hero)} to ${placedTile.biome.name} costs ${turn.costOfPending} Move.`
    : turn.played.length ? `Drag ${heroName(myTurn.hero)} onto a lit tile.`
    : turn.wandering ? `Wandering: drag ${heroName(myTurn.hero)} onto any open tile, or onto the end tile. You only take the random token.`
    : `${heroName(myTurn.hero)} moves next. Play Move cards to pay for a tile, or click Wander to move for free (only the random token is taken).`

  const signOut = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData(meKey, null)
      queryClient.removeQueries({ queryKey: ['hand'] })
      queryClient.removeQueries({ queryKey: gameKey })
    },
  })

  const endTheGame = useMutation({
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
          <Button color="primary" variant="outlined" onClick={() => endTheGame.mutate()} disabled={endTheGame.isPending}>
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
        states={turn.states}
        onPawnDrop={turn.dropPawn}
        pendingHero={turn.pending?.hero}
        turnHero={game.turn?.hero}
        locked={!turn.unlocked}
      />

      {hand.data && (
        <PlayArea
          played={turn.played}
          areaRef={playBar}
          hint={hint}
          mode={turn.phase}
          confirmLabel={isWander ? 'Confirm Wander' : undefined}
          warn={isWander}
          wandering={turn.wandering}
          onToggleWander={myTurn?.phase === 'move' ? turn.toggleWander : undefined}
          wanderDisabled={turn.played.length > 0 || move.isPending}
          confirmEnabled={turn.phase === 'discard' ? !end.isPending : turn.pendingReady && !move.isPending}
          busy={recovering.isPending}
          canRemoveWounds={hasWounds}
          onDraw={() => turn.spendRecover('draw')}
          onRemoveWounds={() => turn.spendRecover('wounds')}
          onSkip={turn.skipRecover}
          onTakeBack={turn.takeBack}
          onConfirm={turn.phase === 'discard' ? turn.endTurn : turn.confirmMove}
        />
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

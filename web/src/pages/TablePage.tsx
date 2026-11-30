import { useRef, useState } from 'react'
import { Alert, AppBar, Box, Button, CircularProgress, Toolbar, Typography } from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { endGame, errorMessage, fetchHand, logout } from '../api/client'
import type { GameState } from '../api/types'
import { meKey, useMe } from '../auth/useMe'
import Hand from '../components/Hand'
import Board from '../components/Path/Board'
import PathMap from '../components/Path/PathMap'
import PlayArea, { type PlayedCard } from '../components/PlayArea'
import ResourcePool from '../components/ResourcePool'
import { moveValue } from '../game/movePlay'
import { gameKey } from '../game/useGame'
import { TABLE_BACKGROUND } from '../theme'

export default function TablePage({ game }: { game: GameState }) {
  const queryClient = useQueryClient()
  const { data: me } = useMe()
  const hand = useQuery({
    queryKey: ['hand'],
    queryFn: fetchHand,
    // The hand is dealt once when the game starts; it only changes when the server says so.
    staleTime: Infinity,
  })

  // Cards played for Move this turn. Only on this screen for now; the server doesn't know about them yet.
  const [played, setPlayed] = useState<PlayedCard[]>([])
  const playBar = useRef<HTMLElement>(null)
  const inHand = (hand.data ?? []).filter((c) => !played.some((p) => p.card.slug === c.slug))

  const playCard = (slug: string) => {
    const card = inHand.find((c) => c.slug === slug)
    if (!card) return
    setPlayed((p) => [...p, { card, play: moveValue(card) }])
  }
  const takeBack = (slug: string) => {
    setPlayed((p) => p.filter((x) => x.card.slug !== slug))
  }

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
          <Typography sx={{ opacity: 0.7 }}>Sir {me?.userName}</Typography>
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

      <Board tiles={game.board} players={game.players} />

      {hand.data && (
        // Confirming does nothing yet.
        <PlayArea played={played} areaRef={playBar} onTakeBack={takeBack} onConfirm={() => {}} />
      )}

      {/* Everyone starts with no resources. Nothing gives or spends them yet. */}
      <ResourcePool />

      {hand.isPending && <CircularProgress sx={{ alignSelf: 'center', mb: 4 }} />}
      {hand.isError && <Alert severity="error" sx={{ m: 2 }}>{errorMessage(hand.error)}</Alert>}
      {hand.data && <Hand cards={inHand} onPlay={playCard} dropZone={playBar} />}
    </Box>
  )
}

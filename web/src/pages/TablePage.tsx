import { Alert, AppBar, Box, Button, CircularProgress, Toolbar, Typography } from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { endGame, errorMessage, fetchHand, logout } from '../api/client'
import type { GameState } from '../api/types'
import { meKey, useMe } from '../auth/useMe'
import Hand from '../components/Hand'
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
            Grail Quest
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

      {/* The table. Nothing happens here yet. */}
      <Box sx={{ flexGrow: 1, display: 'grid', placeItems: 'center', opacity: 0.5 }}>
        <Typography sx={{ fontStyle: 'italic' }}>The table awaits...</Typography>
      </Box>

      {hand.isPending && <CircularProgress sx={{ alignSelf: 'center', mb: 4 }} />}
      {hand.isError && <Alert severity="error" sx={{ m: 2 }}>{errorMessage(hand.error)}</Alert>}
      {hand.data && <Hand cards={hand.data} />}
    </Box>
  )
}

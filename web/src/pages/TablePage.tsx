import { AppBar, Box, Button, CircularProgress, Toolbar, Typography, Alert } from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { errorMessage, fetchHand, logout } from '../api/client'
import { meKey, useMe } from '../auth/useMe'
import Hand from '../components/Hand'

export default function TablePage() {
  const queryClient = useQueryClient()
  const { data: me } = useMe()
  const hand = useQuery({
    queryKey: ['hand'],
    queryFn: () => fetchHand(),
    // The hand is dealt at random, so never re-fetch it behind the player's back (e.g. on window focus).
    staleTime: Infinity,
  })

  const signOut = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData(meKey, null)
      queryClient.removeQueries({ queryKey: ['hand'] })
    },
  })

  return (
    <Box
      sx={{
        height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden',
        background: 'radial-gradient(ellipse at 50% 40%, #2c4a2f 0%, #17291a 60%, #0c150d 100%)',
      }}
    >
      <AppBar position="static" color="transparent" elevation={0} sx={{ borderBottom: '1px solid #b8892b' }}>
        <Toolbar>
          <Typography variant="h5" sx={{ flexGrow: 1, fontFamily: "'UnifrakturMaguntia', serif" }}>
            Grail Quest
          </Typography>
          <Typography sx={{ mr: 2 }}>Sir {me?.userName}</Typography>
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

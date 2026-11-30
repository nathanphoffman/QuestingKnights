import { Alert, Box, Button, CircularProgress, Typography } from '@mui/material'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { joinGame } from '../api/client'
import { gameKey, useGame } from '../game/useGame'
import { useGameLive } from '../game/useGameLive'
import LobbyPage from './LobbyPage'
import TablePage from './TablePage'

/** The first screen after login: hero selection while the game is in the lobby, the table once it starts. */
export default function GamePage() {
  useGameLive()
  const queryClient = useQueryClient()
  const { data: game, isPending, isError, refetch } = useGame()
  const join = useMutation({ mutationFn: joinGame, onSuccess: (nextGame) => queryClient.setQueryData(gameKey, nextGame) })

  // Being on the lobby screen means you are in the game.
  const needsJoin = game?.status === 'lobby' && !game.joined
  useEffect(() => {
    if (needsJoin && !join.isPending && !join.isError) join.mutate()
  }, [needsJoin, join])

  if (isPending) return <Centered><CircularProgress color="primary" /></Centered>

  if (isError)

    return (
      <Centered>
        <Typography sx={{ mb: 2 }}>Cannot reach the server.</Typography>
        <Button variant="outlined" onClick={() => refetch()}>Try again</Button>
      </Centered>
    )

  if (game.status === 'started' && !game.joined)

    return (
      <Centered>
        <Typography variant="h5" sx={{ mb: 1 }}>A game is already in progress.</Typography>
        <Typography sx={{ opacity: 0.8 }}>You can join the next one when the players finish.</Typography>
      </Centered>
    )

  if (join.isError)

    return (
      <Centered>
        <Alert severity="warning" sx={{ mb: 2 }}>The game is full or has already started.</Alert>
        <Button variant="outlined" onClick={() => { join.reset(); void refetch() }}>Try again</Button>
      </Centered>
    )

  return game.status === 'started' ? <TablePage game={game} /> : <LobbyPage game={game} />
}

function Centered({ children }: { children: React.ReactNode }) {
  return <Box sx={{ display: 'grid', placeItems: 'center', height: '100%', textAlign: 'center' }}><Box>{children}</Box></Box>
}

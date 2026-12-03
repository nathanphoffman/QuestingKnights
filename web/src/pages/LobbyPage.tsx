import { Alert, AppBar, Box, Button, Chip, Toolbar, Typography } from '@mui/material'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { errorMessage, leaveGame, logout, pickHero, startGame, unpickHero } from '../api/client'
import type { GameState } from '../api/types'
import CharacterCard from '../components/Character/CharacterCard'
import { seatColour, STATUS } from '../components/Character/heroMeta'
import { meKey, useMe } from '../auth/useMe'
import { gameKey } from '../game/useGame'
import { TABLE_BACKGROUND } from '../theme'

const NEED = 2

/** Who has a hero: me, someone else, or nobody. */
function statusOf(mine: boolean, takenBy: string | null | undefined) {
  if (mine) return STATUS.MINE

  return takenBy ? STATUS.TAKEN : STATUS.FREE
}

/** Everyone chooses 2 heroes here. Heroes other players have taken are locked. */
export default function LobbyPage({ game }: { game: GameState }) {
  const queryClient = useQueryClient()
  const { data: me } = useMe()

  const setGame = (nextGame: GameState) => queryClient.setQueryData(gameKey, nextGame)

  const toggle = useMutation({
    mutationFn: ({ slug, mine }: { slug: string; mine: boolean }) => (mine ? unpickHero(slug) : pickHero(slug)),
    onSuccess: setGame,
    // A pick can be rejected (someone was a moment faster); show why and refresh.
    onError: () => void queryClient.invalidateQueries({ queryKey: gameKey }),
  })

  const start = useMutation({ mutationFn: startGame, onSuccess: setGame })
  const leave = useMutation({
    mutationFn: async () => {
      await leaveGame()
      await logout()
    },
    onSuccess: () => {
      queryClient.setQueryData(meKey, null)
      queryClient.removeQueries({ queryKey: gameKey })
    },
  })

  const myself = game.players.find((player) => player.isMe)
  const myHeroes = myself?.heroes ?? []
  const full = myHeroes.length >= NEED
  const owners = new Map(game.players.map((player) => [player.userId, player]))
  const waitingOn = game.players.filter((player) => !player.ready && !player.isMe)

  const hint = !game.joined ? 'Joining the game...'
    : myHeroes.length < NEED ? `Choose ${NEED - myHeroes.length} more hero${NEED - myHeroes.length === 1 ? '' : 'es'}.`
    : waitingOn.length > 0 ? `Waiting for ${waitingOn.map((player) => player.userName).join(', ')} to choose.`
    : 'Everyone is ready.'

  const error = toggle.error ?? start.error

  return (
    <Box
      sx={{
        minHeight: '100%', display: 'flex', flexDirection: 'column',
        background: TABLE_BACKGROUND,
      }}

    >
      <AppBar position="static" color="transparent" elevation={0} sx={{ borderBottom: '1px solid #b8892b' }}>
        <Toolbar sx={{ flexWrap: 'wrap', gap: 1, py: { xs: 1, md: 0 } }}>
          <Typography variant="h5" sx={{ flexGrow: 1, fontFamily: "'UnifrakturMaguntia', serif" }}>
            Questing Knights
          </Typography>
          <Typography sx={{ mr: 2, display: { xs: 'none', sm: 'block' } }}>Sir {me?.userName}</Typography>
          <Button color="primary" variant="outlined" onClick={() => leave.mutate()}>
            Leave and sign out
          </Button>
        </Toolbar>
      </AppBar>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 4, p: { xs: 2, md: 4 }, alignItems: 'flex-start', maxWidth: 1400, mx: 'auto', width: '100%' }}>
        <Box sx={{ flex: '1 1 640px', minWidth: 0 }}>
          <Typography variant="h3" component="h1" sx={{ color: '#e6c867', mb: 0.5, fontSize: { xs: 32, md: '3rem' } }}>
            Choose your heroes
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5, mb: 3 }}>
            <Typography sx={{ fontStyle: 'italic', opacity: 0.85 }}>
              Pick {NEED}. Their packets will be shuffled into your deck. A hero chosen by another player is locked.
            </Typography>
            <Chip label={`${myHeroes.length} / ${NEED}`} color={full ? 'success' : 'primary'} variant="outlined" />
          </Box>

          {error && <Alert severity="warning" sx={{ mb: 2 }}>{errorMessage(error)}</Alert>}

          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(210px, 100%), 1fr))', gap: 3 }}>
            {game.characters.map((hero) => {
              const mine = hero.takenBy === game.myUserId
              const owner = hero.takenBy ? owners.get(hero.takenBy) : undefined

              return (
                <CharacterCard
                  key={hero.slug}
                  hero={hero}
                  status={statusOf(mine, hero.takenBy)}
                  takenByName={owner?.userName}
                  takenByColour={owner ? seatColour(owner.seat) : undefined}
                  full={full}
                  onToggle={() => game.joined && toggle.mutate({ slug: hero.slug, mine })}
                />
              )
            })}

          </Box>
        </Box>

        <Box
          component="aside"
          aria-label="The fellowship"
          sx={{ flex: { xs: '1 1 100%', md: '0 0 300px' }, maxWidth: '100%', boxSizing: 'border-box', p: 2.5, bgcolor: '#efe0bd', color: '#2b1d12', borderRadius: 2, border: '3px double #b8892b', position: { md: 'sticky' }, top: 16 }}
        >
          <Typography variant="h5" sx={{ fontFamily: "'UnifrakturMaguntia', serif", color: '#8e2318', mb: 0.5 }}>
            The Fellowship
          </Typography>
          <Typography variant="body2" sx={{ mb: 2, opacity: 0.8 }}>
            {game.players.length} of {game.maxPlayers} players have joined
          </Typography>

          {game.players.map((player) => (
            <Box key={player.userId} sx={{ display: 'flex', alignItems: 'center', gap: 1.2, py: 1, borderBottom: '1px solid #d9c393' }}>
              <Box sx={{ width: 14, height: 14, borderRadius: '50%', bgcolor: seatColour(player.seat), flex: 'none' }} />
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 600 }} noWrap>
                  {player.userName}{player.isMe ? ' (you)' : ''}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.85 }}>
                  {player.heroes.length === 0
                    ? 'choosing...'
                    : player.heroes.map((cardSlug) => game.characters.find((hero) => hero.slug === cardSlug)?.name).join(' & ')}
                </Typography>
              </Box>
              <Typography aria-label={player.ready ? 'Ready' : 'Not ready'} sx={{ color: player.ready ? '#2f5130' : '#8e2318' }}>
                {player.ready ? '✓' : '…'}
              </Typography>
            </Box>
          ))}

          <Typography variant="body2" sx={{ mt: 2, mb: 1.5, fontStyle: 'italic' }} role="status">
            {hint}
          </Typography>
          <Button
            fullWidth
            size="large"
            variant="contained"
            disabled={!game.canStart || start.isPending}
            onClick={() => start.mutate()}
            sx={{ bgcolor: '#8e2318', color: '#f6ebcf', '&:hover': { bgcolor: '#a82a1c' }, '&.Mui-disabled': { bgcolor: '#b9a678', color: '#6b5a3e' } }}
          >
            Start the Quest
          </Button>
        </Box>
      </Box>
    </Box>
  )
}

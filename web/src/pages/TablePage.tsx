import { useRef, useState } from 'react'
import { Alert, AppBar, Box, Button, CircularProgress, Toolbar, Typography } from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { answerEvent, endGame, endTurn, fightMonster, hireCompanions, townRecover, errorMessage, fetchHand, logout, moveKnight, recover } from '../api/client'
import type { ActionType, GameState, MoveResult } from '../api/types'
import { LOOT } from '../components/Loot/lootMeta'
import { meKey, useMe } from '../auth/useMe'
import Companions from '../components/Companions'
import EventCard from '../components/EventCard'
import DeckPiles from '../components/DeckPiles'
import Hand from '../components/Hand'
import MonsterCard from '../components/MonsterCard/MonsterCard'
import Board from '../components/Path/Board'
import PathMap from '../components/Path/PathMap'
import PlayArea from '../components/PlayArea'
import ResourcePool from '../components/ResourcePool'
import { gameKey } from '../game/useGame'
import { PHASE } from '../game/constants'
import { fightTotal, sumOf } from '../game/movePlay'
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
    mutationFn: (moveRequest: { hero: string; tile: number; slugs: string[] }) => moveKnight(moveRequest.hero, moveRequest.tile, moveRequest.slugs),
    onSuccess: (result: MoveResult, moveRequest) => {
      const hero = result.game.characters.find((character) => character.slug === moveRequest.hero)?.name ?? moveRequest.hero
      setReport(result.gained.length ? `${hero} collected ${result.gained.map((loot) => LOOT[loot].name).join(' and ')}.` : `${hero} moved.`)
      finish(result)
    },
  })

  const endMutation = useMutation({ mutationFn: (slugs: string[]) => endTurn(slugs), onSuccess: finish })
  const recovering = useMutation({
    mutationFn: (recoverRequest: { mode: 'draw' | 'wounds' | 'skip'; slugs: string[] }) => recover(recoverRequest.slugs, recoverRequest.mode),
    onSuccess: finish,
  })

  const fighting = useMutation({
    mutationFn: (fightRequest: { phase: 'block' | 'attack'; slugs: string[] }) => fightMonster(fightRequest.phase, fightRequest.slugs),
    onSuccess: (result: MoveResult) => {
      const won = result.gained.length ? ` Collected ${result.gained.map((loot) => LOOT[loot].name).join(' and ')}.` : ''
      setReport(`${result.report ?? ''}${won}`)
      finish(result)
    },
  })

  const [hiring, setHiring] = useState<string[]>([])
  const town = useMutation({ mutationFn: townRecover, onSuccess: finish })
  const hire = useMutation({
    mutationFn: (hireRequest: { companions: string[]; slugs: string[] }) => hireCompanions(hireRequest.companions, hireRequest.slugs),
    onSuccess: (result: MoveResult) => {
      setHiring([])
      finish(result)
    },
  })

  const [chosenSymbol, setChosenSymbol] = useState<ActionType>()
  const eventSymbol = game.event?.options.find((option) => option.type === chosenSymbol)?.type ?? game.event?.options[0]?.type
  const answer = useMutation({
    mutationFn: (answerRequest: { type: ActionType; slugs: string[] }) => answerEvent(answerRequest.type, answerRequest.slugs),
    onSuccess: (result: MoveResult) => {
      const won = result.gained.length ? ` Collected ${result.gained.map((loot) => LOOT[loot].name).join(' and ')}.` : ''
      setReport(`${result.report ?? ''}${won}`)
      setChosenSymbol(undefined)
      finish(result)
    },
  })

  const myself = game.players.find((player) => player.isMe)
  // The knight that has the turn, if it is mine.
  const myTurn = game.turn && game.turn.userId === game.myUserId ? { hero: game.turn.hero, phase: game.turn.phase } : undefined
  // Every board tile a knight is standing on blocks it for the others.
  const occupied = new Set(game.players.flatMap((player) => Object.values(player.positions)).filter((position) => position > 0 && position <= game.board.length))
  const turn = useMoveTurn(
    hand.data?.cards, game.board, myTurn, myself?.positions ?? {}, occupied,
    (hero, tile, slugs) => { setReport(undefined); move.mutate({ hero, tile, slugs }) },
    (slugs) => endMutation.mutate(slugs),
    (mode, slugs) => recovering.mutate({ mode, slugs }),
    (phase, slugs) => fighting.mutate({ phase, slugs }),
    hand.data?.companions?.filter((companion) => companion.ready).map((companion) => companion.card),
    eventSymbol,
  )

  // Remove wounds is only possible when there is a wound to remove, in the hand or the discard pile.
  const hasWounds = [...(hand.data?.cards ?? []), ...(hand.data?.discard ?? [])].some((card) => card.variant === 'wound')

  const isFightPhase = turn.phase === PHASE.BLOCK || turn.phase === PHASE.ATTACK
  const fightHint = () => {
    if (!game.fight) return ''
    const blocking = turn.phase === PHASE.BLOCK
    const total = fightTotal(turn.played.map((playedCard) => playedCard.play), blocking ? game.fight.attackMods : game.fight.armourMods)
    const target = blocking ? `Attack ${game.fight.attack}` : `Armour ${game.fight.armour}`

    return `${report ?? ''} Your cards count as ${total} against ${game.fight.name}'s ${target}.`.trim()
  }

  const isTown = turn.phase === PHASE.TOWN
  const isHire = turn.phase === PHASE.HIRE
  const hiringCost = sumOf((game.offer ?? []).filter((companion) => hiring.includes(companion.card.slug)).map((companion) => companion.cost))
  const toggleHire = (slug: string) => setHiring((current) => (current.includes(slug) ? current.filter((found) => found !== slug) : [...current, slug]))

  const isEvent = turn.phase === PHASE.EVENT
  // What a card is worth depends on the symbol, so changing it empties the bar.
  const chooseSymbol = (type: ActionType) => {
    turn.clear()
    setChosenSymbol(type)
  }

  const heroName = (slug: string) => game.characters.find((hero) => hero.slug === slug)?.name ?? slug
  const whoseTurn = game.players.find((player) => player.userId === game.turn?.userId)?.userName
  const placedTile = turn.pending ? game.board[turn.pending.to - 1] : undefined
  // No cards played and a tile placed that isn't the end tile: a wander, which gives up the tile's own resource and action.
  const isWander = !!turn.pending && turn.pending.to <= game.board.length && turn.wandering
  const hint =
    move.isError ? errorMessage(move.error)
    : endMutation.isError ? errorMessage(endMutation.error)
    : recovering.isError ? errorMessage(recovering.error)
    : fighting.isError ? errorMessage(fighting.error)
    : move.isPending || endMutation.isPending || recovering.isPending || fighting.isPending ? 'Working...'
    : !game.turn ? 'Every knight has reached the end.'
    : !myTurn ? `Waiting for ${whoseTurn}'s ${heroName(game.turn.hero)} to ${game.turn.phase === PHASE.MOVE ? 'move' : 'finish their turn'}.`
    : town.isError ? errorMessage(town.error)
    : hire.isError ? errorMessage(hire.error)
    : answer.isError ? errorMessage(answer.error)
    : isFightPhase ? fightHint()
    : isEvent ? `${report ?? ''} Play enough of the chosen symbol, or give in and take the penalty.`.trim()
    : isTown ? `${report ?? ''} Town: Draw 2 cards or Remove 2 wounds for free. You can still play Recover cards after.`.trim()
    : isHire ? `${report ?? ''} Hiring costs ${hiringCost} Command.`.trim()
    : myTurn.phase === PHASE.RECOVER ? `${report ?? ''} Drag Recover cards into the bar, then Draw that many cards or Remove that many wounds. Or skip.`.trim()
    : myTurn.phase === PHASE.DISCARD ? `${report ?? ''} Drag any cards you want to discard into the bar, then end your turn.`.trim()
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
    onSuccess: (nextGame) => {
      queryClient.setQueryData(gameKey, nextGame)
      queryClient.removeQueries({ queryKey: ['hand'] })
    },
  })

  const myHeroes = (game.players.find((player) => player.isMe)?.heroes ?? [])
    .map((slug) => game.characters.find((hero) => hero.slug === slug)?.name)
    .join(' & ')

  return (
    <Box
      sx={{
        minHeight: '100%', height: { xs: 'auto', md: '100%' }, display: 'flex', flexDirection: 'column', overflow: { xs: 'visible', md: 'hidden' },
        background: TABLE_BACKGROUND,
      }}

    >
      <AppBar position="static" color="transparent" elevation={0} sx={{ borderBottom: '1px solid #b8892b' }}>
        <Toolbar sx={{ gap: { xs: 1, md: 2 }, flexWrap: 'wrap', py: { xs: 1, md: 0 } }}>
          <Typography variant="h5" sx={{ flexGrow: 1, fontFamily: "'UnifrakturMaguntia', serif" }}>
            Questing Knights
          </Typography>
          <Typography>{myHeroes}</Typography>
          <Typography>Renown {myself?.renown ?? 0}</Typography>
          <Typography sx={{ opacity: 0.7, display: { xs: 'none', sm: 'block' } }}>Sir {user?.userName}</Typography>
          <Button color="primary" variant="outlined" size="small" onClick={() => endTheGame.mutate()} disabled={endTheGame.isPending}>
            End game
          </Button>
          <Button color="primary" variant="outlined" size="small" onClick={() => signOut.mutate()}>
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

      {game.event && eventSymbol ? (
        <EventCard event={game.event} chosen={eventSymbol} onChoose={chooseSymbol} />
      ) : game.fight ? (
        <Box sx={{ alignSelf: 'center', zoom: 0.6, my: 1 }}>
          <MonsterCard card={game.fight} />
        </Box>
      ) : (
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
      )}

      {isHire && <Companions label="For hire" companions={game.offer ?? []} chosen={hiring} showCost onClick={toggleHire} />}
      <Companions label="Your companions" companions={hand.data?.companions ?? []} chosen={turn.playedSlugs} onClick={turn.playCard} />

      {hand.data && (
        <PlayArea
          played={turn.played}
          areaRef={playBar}
          hint={hint}
          mode={turn.phase}
          confirmLabel={isWander ? 'Confirm Wander' : turn.phase === PHASE.BLOCK ? 'Block' : turn.phase === PHASE.ATTACK ? (turn.played.length ? 'Attack' : 'Flee') : isEvent ? (turn.played.length ? 'Answer' : 'Give in') : isHire ? (hiring.length ? 'Hire' : 'Hire nobody') : undefined}
          warn={isWander}
          wandering={turn.wandering}
          onToggleWander={myTurn?.phase === PHASE.MOVE ? turn.toggleWander : undefined}
          wanderDisabled={turn.played.length > 0 || move.isPending}
          confirmEnabled={isEvent ? !!myTurn && !answer.isPending : isHire ? !!myTurn && !hire.isPending : isFightPhase ? !!myTurn && !fighting.isPending : turn.phase === PHASE.DISCARD ? !endMutation.isPending : turn.pendingReady && !move.isPending}
          busy={recovering.isPending || town.isPending}
          canRemoveWounds={hasWounds}
          onDraw={() => (isTown ? town.mutate('draw') : turn.spendRecover('draw'))}
          onRemoveWounds={() => (isTown ? town.mutate('wounds') : turn.spendRecover('wounds'))}
          onSkip={isTown ? () => town.mutate('skip') : turn.skipRecover}
          onTakeBack={turn.takeBack}
          onConfirm={isEvent ? () => eventSymbol && answer.mutate({ type: eventSymbol, slugs: turn.playedSlugs }) : isHire ? () => hire.mutate({ companions: hiring, slugs: hiring.length ? turn.playedSlugs : [] }) : isFightPhase ? turn.fight : turn.phase === PHASE.DISCARD ? turn.endTurn : turn.confirmMove}
        />
      )}

      {/* Everyone starts with no resources. Nothing gives or spends them yet. */}
      <ResourcePool resources={myself?.resources} />

      {hand.isPending && <CircularProgress sx={{ alignSelf: 'center', mb: 4 }} />}
      {hand.isError && <Alert severity="error" sx={{ m: 2 }}>{errorMessage(hand.error)}</Alert>}
      {hand.data && <DeckPiles drawCount={hand.data.drawCount} discard={hand.data.discard} />}
      {hand.data && <Hand cards={turn.inHand} onPlay={turn.playCard} dropZone={playBar} />}
    </Box>
  )
}

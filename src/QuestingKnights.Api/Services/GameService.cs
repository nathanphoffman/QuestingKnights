using Microsoft.EntityFrameworkCore;
using QuestingKnights.Api.Data;
using QuestingKnights.Api.Models;
using QuestingKnights.Api.Validators;

namespace QuestingKnights.Api.Services;

/// <summary>A broken game rule (e.g. picking a third hero). Shown to the player as a message.</summary>
public class GameRuleException(string message) : Exception(message);

/// <summary>Positions are by hero (0 is the start tile). Resources are by Loot name, e.g. "camlann".</summary>
public record PlayerState(
    string UserId, string UserName, bool IsMe, int Seat, string[] Heroes, bool Ready,
    IReadOnlyDictionary<string, int> Positions, IReadOnlyDictionary<string, int> Resources, int Renown);
public record CharacterState(string Slug, string Name, string Gender, string Epithet, string Focus, string? TakenBy);
public record BiomeState(string Key, string Name, string Tier, string Primary, string Secondary);

/// <summary>One tile of the path map: a biome and the one after it. The last biome has no tile of its own.</summary>
public record PathTileState(BiomeState From, BiomeState To);

/// <summary>One board tile: its biome and what it holds (primary, secondary, or a site such as town).</summary>
public record BoardTileState(BiomeState Biome, string Content, int Cost, string? Token);
public record GameState(
    Guid Id, string Status, bool Joined, string MyUserId, int MaxPlayers, bool CanStart,
    PlayerState[] Players, CharacterState[] Characters, PathTileState[] Path, BoardTileState[] Board, TurnState? Turn, MonsterCard? Fight, CompanionState[] Offer, QuestEvent? Event);

public record CompanionState(ActionCard Card, int Cost, bool Ready);

/// <summary>Whose knight has the turn and what phase it is in ("move", "block", "attack", "event", "town", "hire", "recover" or "discard"). Null until the game starts, or once every knight has reached the end.</summary>
public record TurnState(string UserId, string Hero, string Phase);

/// <summary>What a confirmed move did: the new game and hand, and the Loot the knight collected on landing.</summary>
public record MoveResult(GameState Game, HandState Hand, string[] Gained, string? Report = null);

/// <summary>What a Block or Attack did, in words, and the Loot it won.</summary>
public record FightResult(string Report, string[] Gained);

/// <summary>A player's cards: the hand, how many are left to draw, and the discard pile (oldest first).</summary>
public record HandState(IReadOnlyList<ActionCard> Cards, int DrawCount, IReadOnlyList<ActionCard> Discard, IReadOnlyList<CompanionState>? Companions = null);

/// <summary>The ways Recover can be spent in the Recover phase.</summary>
public static class RecoverMode
{
    public const string Draw = "draw";
    public const string Wounds = "wounds";
    public const string Skip = "skip";
}

public static class HandDealer
{
    public const int StartingHandSize = 5;

    /// <summary>Picks `size` different cards at random from the pool (or the whole pool if it is smaller).</summary>
    public static List<T> Deal<T>(IEnumerable<T> pool, int size, Random random)
    {
        var cards = pool.ToArray();
        random.Shuffle(cards);

        return cards.Take(size).ToList();
    }
}

public class GameService(AppDbContext database)
{
    public const int MaxPlayers = 5;
    public const int HeroesPerPlayer = 2;
    public const int TownRecover = 2;
    private const int VillageOffer = 1;
    private const int CastleOffer = 3;
    private const string WitchTower = "witch-tower";
    private const int TowerMonsters = 2;

    private const string JoinFirstMessage = "Join the game first.";
    private const string NotInHandMessage = "Those cards are not all in your hand.";

    /// <summary>The games with their players and picks loaded (Include loads a list, ThenInclude loads what hangs off it).</summary>
    private IQueryable<Game> ActiveGames() => database.Games
        .Include(game => game.Players).ThenInclude(player => player.User)
        .Include(game => game.Players).ThenInclude(player => player.Picks)
        .AsSplitQuery();

    /// <summary>The game everyone is in right now. Starts a fresh lobby if there is none.</summary>
    public async Task<Game> GetOrCreateCurrentAsync(CancellationToken cancellationToken = default)
    {
        var current = await ActiveGames().FirstOrDefaultAsync(game => game.IsActive == true, cancellationToken);

        if (current is not null) return current;

        database.Games.Add(new Game { Id = Guid.NewGuid() });

        try
        {
            await database.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException)
        {
            // Someone else created the lobby at the same moment; use theirs.
        }

        database.ChangeTracker.Clear();

        return await ActiveGames().FirstAsync(game => game.IsActive == true, cancellationToken);
    }

    public async Task<GameState> GetStateAsync(string userId, CancellationToken cancellationToken = default) =>
        await ToStateWithFightAsync(await GetOrCreateCurrentAsync(cancellationToken), userId, cancellationToken);

    private async Task<GameState> ToStateWithFightAsync(Game game, string userId, CancellationToken cancellationToken)
    {
        var monster = game.FightMonster is null
            ? null
            : await database.MonsterCards.AsNoTracking().FirstOrDefaultAsync(card => card.Slug == game.FightMonster, cancellationToken);

        return ToState(game, userId) with { Fight = monster };
    }

    public async Task JoinAsync(string userId, CancellationToken cancellationToken = default)
    {
        var game = await GetOrCreateCurrentAsync(cancellationToken);

        if (game.Players.Any(player => player.UserId == userId)) return;
        RequireLobby(game, "This game has already started.");

        if (game.Players.Count >= MaxPlayers) throw new GameRuleException("The game is full.");

        database.GamePlayers.Add(new GamePlayer { GameId = game.Id, UserId = userId });
        await SaveAsync("You are already in this game.", cancellationToken);
    }

    /// <summary>Leave the lobby. Your picks are released for others.</summary>
    public async Task LeaveAsync(string userId, CancellationToken cancellationToken = default)
    {
        var game = await GetOrCreateCurrentAsync(cancellationToken);
        RequireLobby(game, "The game has started. End it to leave.");
        var myPlayer = game.Players.FirstOrDefault(player => player.UserId == userId);

        if (myPlayer is null) return;
        database.GamePlayers.Remove(myPlayer); // picks go with it
        await database.SaveChangesAsync(cancellationToken);
    }

    public async Task PickAsync(string userId, string slug, CancellationToken cancellationToken = default)
    {
        var game = await GetOrCreateCurrentAsync(cancellationToken);
        RequireLobby(game, "Heroes can only be chosen before the game starts.");
        var myPlayer = game.Players.FirstOrDefault(player => player.UserId == userId) ?? throw new GameRuleException(JoinFirstMessage);
        var hero = Characters.Find(slug) ?? throw new GameRuleException("Unknown hero.");

        if (myPlayer.Picks.Any(pick => pick.CharacterSlug == slug)) return;

        foreach (var player in game.Players)
        {
            if (player.Picks.Any(pick => pick.CharacterSlug == slug))
                throw new GameRuleException($"{hero.Name} is already chosen by {player.User.UserName}.");
        }


        if (myPlayer.Picks.Count >= HeroesPerPlayer)

            throw new GameRuleException($"You already have {HeroesPerPlayer} heroes. Put one back first.");

        database.CharacterPicks.Add(new CharacterPick { GameId = game.Id, GamePlayerId = myPlayer.Id, CharacterSlug = slug });
        await SaveAsync($"Someone just chose {hero.Name}.", cancellationToken);
    }

    public async Task UnpickAsync(string userId, string slug, CancellationToken cancellationToken = default)
    {
        var game = await GetOrCreateCurrentAsync(cancellationToken);
        RequireLobby(game, "Heroes can only be changed before the game starts.");
        var pick = game.Players.FirstOrDefault(player => player.UserId == userId)?.Picks.FirstOrDefault(found => found.CharacterSlug == slug);

        if (pick is null) return;
        database.CharacterPicks.Remove(pick);
        await database.SaveChangesAsync(cancellationToken);
    }

    /// <summary>Starts the game once everyone has chosen their heroes, and deals each player a hand.</summary>
    public async Task StartAsync(string userId, CancellationToken cancellationToken = default)
    {
        var game = await GetOrCreateCurrentAsync(cancellationToken);
        RequireLobby(game, "The game has already started.");

        if (game.Players.All(player => player.UserId != userId)) throw new GameRuleException(JoinFirstMessage);

        if (!AllReady(game)) throw new GameRuleException($"Every player needs to choose {HeroesPerPlayer} heroes first.");

        // Not hero-specific yet: everyone gets their own shuffled deck of the sample action cards.
        // The top five are the hand and the rest wait to be drawn.
        var pool = await database.ActionCards.Where(card => card.Variant != CardVariant.Wound && card.Variant != CardVariant.Artifact).Select(card => card.Slug).ToListAsync(cancellationToken);

        foreach (var player in game.Players)
        {
            var deck = HandDealer.Deal(pool, pool.Count, Random.Shared);
            player.HandCardSlugs = deck.Take(HandDealer.StartingHandSize).ToList();
            player.DrawPileSlugs = deck.Skip(HandDealer.StartingHandSize).ToList();
            player.DiscardSlugs = [];
            player.Loot = new int[LootRules.KindCount];
            player.Renown = 0;
            player.Companions = [];
            player.UsedCompanions = [];
        }

        game.CompanionDeck = Companions.All.Select(companion => companion.Slug).ToList();
        game.CompanionOffer = [];
        game.NextMonsters = [];
        game.FightForArtifact = false;
        game.EventDeck = HandDealer.Deal(QuestEvents.All.Select(found => found.Slug), QuestEvents.All.Length, Random.Shared);
        game.CurrentEvent = null;
        game.RouteBiomes = PathGenerator.Roll(Random.Shared);
        game.BoardBiomes = PathGenerator.RollBoard(game.RouteBiomes, MaxPlayers - game.Players.Count, Random.Shared)
            .Select(tile => tile.ToString()).ToList();
        game.BoardTokens = PathGenerator.RollTokens(game.BoardBiomes.Count, Random.Shared);
        PlaceKnightsOnStart(game);

        game.Status = GameStatus.Started;
        await database.SaveChangesAsync(cancellationToken);
    }

    /// <summary>
    /// Everyone starts on the start tile. Turns go in seat order: each player's first knight, then each player's second.
    /// A knight that arrived later goes first, so earlier turns get a higher (less negative) Arrival.
    /// </summary>
    private static void PlaceKnightsOnStart(Game game)
    {
        var seated = game.Players.OrderBy(player => player.JoinedUtc).ThenBy(player => player.Id).ToList();

        for (var seat = 0; seat < seated.Count; seat++)
        {
            var knights = seated[seat].Picks.OrderBy(pick => pick.PickedUtc).ThenBy(pick => pick.Id).ToList();

            for (var order = 0; order < knights.Count; order++)
            {
                knights[order].Position = 0;
                knights[order].Arrival = -(order * seated.Count + seat);
            }
        }
    }

    /// <summary>Ends the current game for everyone. The next visit starts a fresh lobby.</summary>
    public async Task EndAsync(string userId, CancellationToken cancellationToken = default)
    {
        var game = await GetOrCreateCurrentAsync(cancellationToken);

        if (game.Players.All(player => player.UserId != userId)) throw new GameRuleException("Only players in the game can end it.");
        game.Status = GameStatus.Finished;
        game.IsActive = null;
        await database.SaveChangesAsync(cancellationToken);
    }

    /// <summary>
    /// Solo play: ends the current game if only guests are in it, so a new guest starts in a fresh lobby
    /// instead of waiting on guests who left. A game with a real account in it is left alone.
    /// </summary>
    public async Task ClearGuestGameAsync(CancellationToken cancellationToken = default)
    {
        var game = await GetOrCreateCurrentAsync(cancellationToken);

        if (game.Players.Count == 0 || game.Players.Any(player => !AuthRules.IsGuest(player.User.Email))) return;
        game.Status = GameStatus.Finished;
        game.IsActive = null;
        await database.SaveChangesAsync(cancellationToken);
    }

    /// <summary>The player's hand, in order. Empty if the game hasn't started or they aren't in it.</summary>
    public async Task<IReadOnlyList<ActionCard>> GetHandAsync(string userId, CancellationToken cancellationToken = default)
    {
        var game = await GetOrCreateCurrentAsync(cancellationToken);
        var myPlayer = game.Players.FirstOrDefault(player => player.UserId == userId);

        if (game.Status != GameStatus.Started || myPlayer is null) return [];

        var cards = await database.ActionCards.AsNoTracking().Where(card => myPlayer.HandCardSlugs.Contains(card.Slug)).ToListAsync(cancellationToken);

        return InOrder(myPlayer.HandCardSlugs, cards);
    }

    /// <summary>
    /// Uses up cards from the hand: they go to the discard pile, then the player draws back up to 5 from the deck.
    /// A hand already at 5 or more draws nothing. If the deck runs out the hand just stays smaller;
    /// the deck never reshuffles on its own.
    /// </summary>
    public async Task SpendAsync(string userId, IReadOnlyList<string> slugs, CancellationToken cancellationToken = default)
    {
        var (_, myPlayer) = await RequireRunningAsync(userId, cancellationToken);

        if (slugs.Count == 0) throw new GameRuleException("Pick at least one card.");
        Discard(myPlayer, slugs);
        RedrawToFive(myPlayer);
        await database.SaveChangesAsync(cancellationToken);
    }

    /// <summary>
    /// The first half of a turn: Move, then the Action. Only the knight furthest back can move, and only forward.
    /// There are three kinds of move:
    /// <list type="bullet">
    /// <item>Paid: the cards played pay (a Move card is worth what it says, any other card 1) for 1 per space skipped over plus the
    /// Move cost of the tile. The cards are discarded and the knight takes the tile's Loot (its own resource, if it is a
    /// resource tile) and the random token on it, if nobody has taken it.</item>
    /// <item>Wander: no cards at all. The knight can go to any open tile ahead, but only takes the random token. It takes no
    /// tile action. It still takes up the tile, so nobody else can land there.</item>
    /// <item>The end tile: free from anywhere. The action there is a full reshuffle: hand, discard pile and deck are shuffled
    /// together and a new hand of 5 is drawn. Any number of knights can be there.</item>
    /// </list>
    /// A paid move onto a fight tile draws a monster and the turn goes to <see cref="BlockAsync"/> instead.
    /// Any of those three first draws an event (<see cref="AnswerEventAsync"/>).
    /// A Town leads to <see cref="TownRecoverAsync"/>, and a Village or Castle to <see cref="HireAsync"/>.
    /// Otherwise the turn waits in the Recover phase until <see cref="RecoverAsync"/>. Returns the Loot kept (over 5 is lost).
    /// </summary>
    public async Task<string[]> MoveAsync(string userId, string hero, int tile, IReadOnlyList<string> slugs, CancellationToken cancellationToken = default)
    {
        var (game, myPlayer) = await RequireRunningAsync(userId, cancellationToken);

        if (game.TurnPhase != TurnPhase.Move) throw new GameRuleException("Finish your turn first: recover, discard, then end it.");
        var knight = myPlayer.Picks.FirstOrDefault(pick => pick.CharacterSlug == hero) ?? throw new GameRuleException("That is not one of your knights.");
        var next = NextKnight(game);

        if (next is null || next.Value.Pick.CharacterSlug != hero)

            throw new GameRuleException(NotYourTurnMessage(next, userId));

        var board = game.BoardBiomes.Select(BoardTile.Parse).ToList();
        var endTile = board.Count + 1;

        if (tile < 1 || tile > endTile) throw new GameRuleException("There is no such tile.");

        if (tile <= knight.Position) throw new GameRuleException("Knights only move forward.");

        var kept = new List<string>();
        MonsterCard? monster = null;
        var action = TurnPhase.Recover;

        if (tile == endTile)
        {
            // The end tile: free from anywhere. The cards played, if any, are not used.
            knight.Position = tile;
            Reshuffle(myPlayer);
        }
        else
        {
            if (game.Players.SelectMany(player => player.Picks).Any(other => other != knight && other.Position == tile))

                throw new GameRuleException("Another knight is standing on that tile.");
            var landed = board[tile - 1];
            var biome = Biomes.Find(landed.Biome) ?? throw new GameRuleException("That tile is not on the board.");
            var gains = new List<string>();

            if (slugs.Count > 0)
            {
                RequireInHand(myPlayer, slugs);
                var played = await CardsAsync(slugs, cancellationToken);
                RequireCompanionsDo(played, ActionType.Move);
                var cost = tile - knight.Position - 1 + MoveCosts.For(biome, landed.Content);
                var available = played.Sum(MoveRules.ValueOf);

                if (available < cost) throw new GameRuleException($"That move costs {cost} but the cards played give {available}.");

                Discard(myPlayer, slugs); // Move: pay with the cards.

                if (LootRules.FromTile(biome, landed.Content) is { } ownLoot) gains.Add(ownLoot); // Action: the tile's own resource first
                if (landed.Content == WitchTower)
                {
                    var hollows = await database.MonsterCards.AsNoTracking().Where(card => card.Deck == MonsterDeck.Hollows).ToListAsync(cancellationToken);
                    var drawn = HandDealer.Deal(hollows, TowerMonsters, Random.Shared);
                    monster = drawn[0];
                    game.NextMonsters = drawn.Skip(1).Select(card => card.Slug).ToList();
                    game.FightForArtifact = true;
                }
                else monster = await DrawMonsterAsync(landed.Content, cancellationToken);

                if (monster is not null) action = TurnPhase.Block;
                else if (landed.Content == "town") action = TurnPhase.Town;
                else if (landed.Content is "village" or "castle" && OfferCompanions(game, landed.Content)) action = TurnPhase.Hire;

                if (landed.Content is "town" or "village" or "castle" && game.EventDeck.Count > 0)
                {
                    game.CurrentEvent = game.EventDeck[0];
                    game.EventDeck = [.. game.EventDeck.Skip(1), game.CurrentEvent];
                    game.AfterEvent = action;
                    action = TurnPhase.Event;
                }
            }

            var token = tile <= game.BoardTokens.Count ? game.BoardTokens[tile - 1] : "";

            if (token != "")
            {
                gains.Add(token); // then the token that was placed there
                var tokens = game.BoardTokens.ToList();
                tokens[tile - 1] = "";
                game.BoardTokens = tokens;
            }

            knight.Position = tile;
            var (loot, taken) = LootRules.Add(myPlayer.Loot, gains);
            myPlayer.Loot = loot;
            kept.AddRange(taken);
        }

        knight.Arrival = game.Players.SelectMany(player => player.Picks).Max(pick => pick.Arrival) + 1;
        game.TurnPhase = action;
        game.FightMonster = monster?.Slug;
        game.TurnKnight = hero;
        await database.SaveChangesAsync(cancellationToken);

        return [.. kept];
    }

    /// <summary>Puts random companions on offer. False if there are none left to hire.</summary>
    private static bool OfferCompanions(Game game, string content)
    {
        game.CompanionOffer = HandDealer.Deal(game.CompanionDeck, content == "castle" ? CastleOffer : VillageOffer, Random.Shared);

        return game.CompanionOffer.Count > 0;
    }

    /// <summary>
    /// Answer an event with one of its symbols (a card without it counts 1 sideways). Enough wins the reward; anything less,
    /// including no cards, takes the penalty. The cards are discarded either way, then the tile's own action follows.
    /// </summary>
    public async Task<FightResult> AnswerEventAsync(string userId, ActionType type, IReadOnlyList<string> slugs, CancellationToken cancellationToken = default)
    {
        var (game, myPlayer) = await RequireTurnAsync(userId, TurnPhase.Event, cancellationToken);
        var current = QuestEvents.Find(game.CurrentEvent) ?? throw new GameRuleException("There is no event.");
        var option = current.Options.FirstOrDefault(found => found.Type == type) ?? throw new GameRuleException("That won't answer this event.");
        RequireInHand(myPlayer, slugs);
        var played = await CardsAsync(slugs, cancellationToken);
        RequireCompanionsDo(played, type);
        var total = FightRules.Total(played, type, []);
        var passed = total >= option.Needed;
        var outcome = passed ? current.Reward : current.Penalty;

        Discard(myPlayer, slugs);
        myPlayer.Renown += outcome.Renown;
        myPlayer.HandCardSlugs = [.. myPlayer.HandCardSlugs, .. Enumerable.Repeat(ActionCard.WoundSlug, outcome.Wounds)];
        var gained = Array.Empty<string>();

        if (outcome.Loot > 0)
        {
            var (loot, taken) = LootRules.Add(myPlayer.Loot, PathGenerator.RollTokens(outcome.Loot, Random.Shared));
            myPlayer.Loot = loot;
            gained = [.. taken];
        }
        else if (outcome.Loot < 0) myPlayer.Loot = LoseLoot(myPlayer.Loot, -outcome.Loot);

        game.CurrentEvent = null;
        game.TurnPhase = game.AfterEvent;
        await database.SaveChangesAsync(cancellationToken);

        return new FightResult($"{current.Name}: {(passed ? "you came out well" : "it turned sour")}. {Describe(outcome)}", gained);
    }

    /// <summary>Takes up to <paramref name="count"/> Loot at random.</summary>
    private static int[] LoseLoot(int[] loot, int count)
    {
        var left = loot.ToArray();

        for (; count > 0 && left.Sum() > 0; count--)
        {
            var held = Enumerable.Range(0, left.Length).Where(kind => left[kind] > 0).ToArray();
            left[held[Random.Shared.Next(held.Length)]]--;
        }

        return left;
    }

    private static string Describe(EventOutcome outcome)
    {
        var parts = new List<string>();

        if (outcome.Renown != 0) parts.Add($"{outcome.Renown:+0;-0} Renown");

        if (outcome.Loot != 0) parts.Add($"{outcome.Loot:+0;-0} Loot");

        if (outcome.Wounds != 0) parts.Add($"{outcome.Wounds} wound(s)");

        return string.Join(", ", parts) + ".";
    }

    /// <summary>A Town's free Recover, before the Recover phase, so Recover cards drawn here can be played right after.</summary>
    public async Task TownRecoverAsync(string userId, string mode, CancellationToken cancellationToken = default)
    {
        var (game, myPlayer) = await RequireTurnAsync(userId, TurnPhase.Town, cancellationToken);

        if (mode == RecoverMode.Wounds) game.Scars += RemoveWounds(myPlayer, [], TownRecover);
        else if (mode == RecoverMode.Draw) DrawCards(myPlayer, [], TownRecover);
        else if (mode != RecoverMode.Skip) throw new GameRuleException("Recover to draw cards or to remove wounds.");

        game.TurnPhase = TurnPhase.Recover;
        await database.SaveChangesAsync(cancellationToken);
    }

    /// <summary>Hire any of the companions on offer, paying their total cost with Command. Hiring none is fine.</summary>
    public async Task HireAsync(string userId, IReadOnlyList<string> wanted, IReadOnlyList<string> slugs, CancellationToken cancellationToken = default)
    {
        var (game, myPlayer) = await RequireTurnAsync(userId, TurnPhase.Hire, cancellationToken);

        if (wanted.Distinct().Count() != wanted.Count || wanted.Any(slug => !game.CompanionOffer.Contains(slug)))
            throw new GameRuleException("That companion is not on offer.");

        if (wanted.Count > 0)
        {
            RequireInHand(myPlayer, slugs);
            var played = await CardsAsync(slugs, cancellationToken);
            RequireCompanionsDo(played, ActionType.Command);
            var cost = wanted.Sum(slug => Companions.Find(slug)!.Cost);
            var command = FightRules.Total(played, ActionType.Command, []);

            if (command < cost) throw new GameRuleException($"Hiring costs {cost} Command but the cards played give {command}.");
            Discard(myPlayer, slugs);
            myPlayer.Companions = [.. myPlayer.Companions, .. wanted];
            game.CompanionDeck = game.CompanionDeck.Except(wanted).ToList();
        }

        game.CompanionOffer = [];
        game.TurnPhase = TurnPhase.Recover;
        await database.SaveChangesAsync(cancellationToken);
    }

    private async Task<(Game Game, GamePlayer MyPlayer)> RequireTurnAsync(string userId, TurnPhase phase, CancellationToken cancellationToken)
    {
        var (game, myPlayer) = await RequireRunningAsync(userId, cancellationToken);

        if (game.TurnPhase != phase || myPlayer.Picks.All(pick => pick.CharacterSlug != game.TurnKnight))
            throw new GameRuleException($"It is not time to {phase.ToString().ToLowerInvariant()}.");

        return (game, myPlayer);
    }

    /// <summary>A companion can't be played sideways: it only counts for its own ability.</summary>
    private static void RequireCompanionsDo(IEnumerable<ActionCard> played, ActionType type)
    {
        if (played.Any(card => card.Variant == CardVariant.Companion && card.Effects.All(effect => effect.Type != type)))
            throw new GameRuleException($"That companion can't help with {type}.");
    }

    /// <summary>A random monster from the deck a fight tile names, or null if the tile is not a fight.</summary>
    private async Task<MonsterCard?> DrawMonsterAsync(string content, CancellationToken cancellationToken)
    {
        if (!Enum.GetValues<MonsterDeck>().Any(deck => deck.ToString().Equals(content, StringComparison.OrdinalIgnoreCase))) return null;
        var wanted = Enum.Parse<MonsterDeck>(content, ignoreCase: true);
        var monsters = await database.MonsterCards.AsNoTracking().Where(card => card.Deck == wanted).ToListAsync(cancellationToken);

        return monsters.Count == 0 ? null : monsters[Random.Shared.Next(monsters.Count)];
    }

    /// <summary>The first half of a fight: play cards to Block (none is fine). Attacks that get through add wounds to the hand.</summary>
    public async Task<FightResult> BlockAsync(string userId, IReadOnlyList<string> slugs, CancellationToken cancellationToken = default)
    {
        var (game, myPlayer, monster, played) = await RequireFightAsync(userId, TurnPhase.Block, slugs, cancellationToken);
        RequireCompanionsDo(played, ActionType.Block);
        var block = FightRules.Total(played, ActionType.Block, monster.AttackMods);
        var wounds = FightRules.Wounds(monster, block);

        if (slugs.Count > 0) Discard(myPlayer, slugs);
        myPlayer.HandCardSlugs = [.. myPlayer.HandCardSlugs, .. Enumerable.Repeat(ActionCard.WoundSlug, wounds)];
        game.TurnPhase = TurnPhase.Attack;
        await database.SaveChangesAsync(cancellationToken);

        return new FightResult($"You blocked {block} of {monster.Name}'s Attack {monster.Attack} and took {wounds} wound(s).", []);
    }

    /// <summary>The second half of a fight: reaching the Armour wins Renown and random Loot; falling short means fleeing and losing Renown.</summary>
    public async Task<FightResult> AttackAsync(string userId, IReadOnlyList<string> slugs, CancellationToken cancellationToken = default)
    {
        var (game, myPlayer, monster, played) = await RequireFightAsync(userId, TurnPhase.Attack, slugs, cancellationToken);
        RequireCompanionsDo(played, ActionType.Attack);
        var attack = FightRules.Total(played, ActionType.Attack, monster.ArmourMods);
        var gained = Array.Empty<string>();
        string report;

        if (slugs.Count > 0) Discard(myPlayer, slugs);

        if (attack >= monster.Armour)
        {
            var (loot, taken) = LootRules.Add(myPlayer.Loot, PathGenerator.RollTokens(monster.Loot, Random.Shared));
            myPlayer.Loot = loot;
            myPlayer.Renown += monster.Renown;
            gained = [.. taken];
            report = $"You defeated {monster.Name} and won {monster.Renown} Renown.";
        }
        else
        {
            myPlayer.Renown -= monster.FleeRenownLoss;
            report = $"Attack {attack} did not beat Armour {monster.Armour}. You fled and lost {monster.FleeRenownLoss} Renown.";
        }

        var won = attack >= monster.Armour;

        if (won && game.NextMonsters.Count > 0)
        {
            // The next monster steps up.
            game.FightMonster = game.NextMonsters[0];
            game.NextMonsters = game.NextMonsters.Skip(1).ToList();
            game.TurnPhase = TurnPhase.Block;
        }
        else
        {
            if (won && game.FightForArtifact && await GainArtifactAsync(game, myPlayer, cancellationToken) is { } artifact)
                report += $" You claimed {artifact}; it is now in your deck.";
            game.FightMonster = null;
            game.NextMonsters = [];
            game.FightForArtifact = false;
            game.TurnPhase = TurnPhase.Recover;
        }

        await database.SaveChangesAsync(cancellationToken);

        return new FightResult(report, gained);
    }

    /// <summary>A random artifact nobody owns goes into the player's draw pile at a random spot. Returns its name, or null if none are left.</summary>
    private async Task<string?> GainArtifactAsync(Game game, GamePlayer myPlayer, CancellationToken cancellationToken)
    {
        var owned = game.Players.SelectMany(player => player.HandCardSlugs.Concat(player.DrawPileSlugs).Concat(player.DiscardSlugs)).ToHashSet();
        var free = (await database.ActionCards.AsNoTracking().Where(card => card.Variant == CardVariant.Artifact).ToListAsync(cancellationToken))
            .Where(card => !owned.Contains(card.Slug)).ToList();

        if (free.Count == 0) return null;
        var artifact = free[Random.Shared.Next(free.Count)];
        var pile = myPlayer.DrawPileSlugs.ToList();
        pile.Insert(Random.Shared.Next(pile.Count + 1), artifact.Slug);
        myPlayer.DrawPileSlugs = pile;

        return artifact.Name;
    }

    private async Task<(Game Game, GamePlayer MyPlayer, MonsterCard Monster, List<ActionCard> Played)> RequireFightAsync(
        string userId, TurnPhase phase, IReadOnlyList<string> slugs, CancellationToken cancellationToken)
    {
        var (game, myPlayer) = await RequireTurnAsync(userId, phase, cancellationToken);
        RequireInHand(myPlayer, slugs);
        var monster = await database.MonsterCards.AsNoTracking().FirstAsync(card => card.Slug == game.FightMonster, cancellationToken);
        var played = await CardsAsync(slugs, cancellationToken);

        return (game, myPlayer, monster, played);
    }

    /// <summary>Why a player can't move this knight: it is their other knight's turn, or someone else's.</summary>
    private static string NotYourTurnMessage((GamePlayer Player, CharacterPick Pick)? next, string userId)
    {
        var nextHero = Characters.Find(next?.Pick.CharacterSlug ?? "")?.Name;

        if (next is { } mover && mover.Player.UserId == userId)
            return $"{nextHero} is furthest back, so that knight moves next.";

        return $"It is not your turn: {next?.Player.User.UserName}'s {nextHero} moves next.";
    }

    /// <summary>
    /// The Recover phase, after the move. Play Recover cards and pool their values, then spend the points one way: draw that
    /// many cards from the deck, or remove that many wounds (from the hand first, then the discard pile) to the Scar pile.
    /// The cards played are discarded. Only Recover cards count (a card played sideways can't be Recover). Mode "skip" with no
    /// cards moves on without recovering. Only the player whose turn it is. Moves the turn on to the Discard phase.
    /// </summary>
    public async Task RecoverAsync(string userId, IReadOnlyList<string> slugs, string mode, CancellationToken cancellationToken = default)
    {
        var (game, myPlayer) = await RequireRunningAsync(userId, cancellationToken);

        if (game.TurnPhase != TurnPhase.Recover || myPlayer.Picks.All(pick => pick.CharacterSlug != game.TurnKnight))

            throw new GameRuleException("It is not time to recover: move first.");

        if (mode == RecoverMode.Skip)
        {
            if (slugs.Count > 0) throw new GameRuleException("Skip recovering without any cards.");
        }
        else
        {
            var points = await RecoverPointsAsync(myPlayer, slugs, mode, cancellationToken);

            if (mode == RecoverMode.Wounds) game.Scars += RemoveWounds(myPlayer, slugs, points);
            else DrawCards(myPlayer, slugs, points);
        }

        game.TurnPhase = TurnPhase.Discard;
        await database.SaveChangesAsync(cancellationToken);
    }

    /// <summary>Checks the cards played to recover and adds up their Recover points.</summary>
    private async Task<int> RecoverPointsAsync(GamePlayer myPlayer, IReadOnlyList<string> slugs, string mode, CancellationToken cancellationToken)
    {
        if (mode != RecoverMode.Draw && mode != RecoverMode.Wounds) throw new GameRuleException("Recover to draw cards or to remove wounds.");

        if (slugs.Count == 0) throw new GameRuleException("Play at least one Recover card.");
        RequireInHand(myPlayer, slugs);
        var played = await CardsAsync(slugs, cancellationToken);

        if (!played.All(IsRecoverCard)) throw new GameRuleException("Only Recover cards can be played to recover.");

        return played.Sum(RecoverValue);
    }

    private static bool IsRecoverCard(ActionCard card) => card.Effects.Any(effect => effect.Type == ActionType.Recover);

    /// <summary>The Recover points on a card: the sum of its Recover effects.</summary>
    private static int RecoverValue(ActionCard card) => card.Effects.Where(effect => effect.Type == ActionType.Recover).Sum(effect => effect.Value);

    /// <summary>Discards the cards played, then removes up to <paramref name="points"/> wounds (hand first, then discard pile). Returns how many were removed.</summary>
    private static int RemoveWounds(GamePlayer myPlayer, IReadOnlyList<string> slugs, int points)
    {
        var inHand = myPlayer.HandCardSlugs.Count(slug => slug == ActionCard.WoundSlug);
        var inDiscard = myPlayer.DiscardSlugs.Count(slug => slug == ActionCard.WoundSlug);

        if (inHand + inDiscard == 0) throw new GameRuleException("There are no wounds to remove.");
        Discard(myPlayer, slugs);
        var fromHand = Math.Min(points, inHand);
        var fromDiscard = Math.Min(points - fromHand, inDiscard);
        myPlayer.HandCardSlugs = RemoveFirst(myPlayer.HandCardSlugs, ActionCard.WoundSlug, fromHand);
        myPlayer.DiscardSlugs = RemoveFirst(myPlayer.DiscardSlugs, ActionCard.WoundSlug, fromDiscard);

        return fromHand + fromDiscard;
    }

    /// <summary>Discards the cards played, then draws up to <paramref name="points"/> cards from the deck (fewer if it runs out).</summary>
    private static void DrawCards(GamePlayer myPlayer, IReadOnlyList<string> slugs, int points)
    {
        Discard(myPlayer, slugs);
        var drawn = Math.Min(points, myPlayer.DrawPileSlugs.Count);
        myPlayer.HandCardSlugs = [.. myPlayer.HandCardSlugs, .. myPlayer.DrawPileSlugs.Take(drawn)];
        myPlayer.DrawPileSlugs = myPlayer.DrawPileSlugs.Skip(drawn).ToList();
    }

    /// <summary>The list without the first <paramref name="count"/> copies of <paramref name="slug"/>.</summary>
    private static List<string> RemoveFirst(IEnumerable<string> list, string slug, int count)
    {
        var result = new List<string>();

        foreach (var item in list)
        {
            if (item == slug && count > 0) count--;
            else result.Add(item);
        }

        return result;
    }

    /// <summary>
    /// The second half of a turn: discard any cards you like (none is fine), then the hand is drawn back up to 5 and the turn
    /// ends, so the knight furthest back moves next. Only the player whose turn it is, and only after their move.
    /// </summary>
    public async Task EndTurnAsync(string userId, IReadOnlyList<string> discardSlugs, CancellationToken cancellationToken = default)
    {
        var (game, myPlayer) = await RequireRunningAsync(userId, cancellationToken);

        if (game.TurnPhase != TurnPhase.Discard || myPlayer.Picks.All(pick => pick.CharacterSlug != game.TurnKnight))

            throw new GameRuleException("It is not time to end your turn: move first.");

        if (discardSlugs.Any(myPlayer.Companions.Contains)) throw new GameRuleException("Companions can't be discarded.");

        if (discardSlugs.Count > 0) Discard(myPlayer, discardSlugs);
        RedrawToFive(myPlayer);
        game.TurnPhase = TurnPhase.Move;
        game.TurnKnight = null;
        await database.SaveChangesAsync(cancellationToken);
    }

    /// <summary>
    /// The full reshuffle at the end tile: the hand, the discard pile and the deck are shuffled together into a new deck,
    /// and a new hand of 5 is drawn from it.
    /// </summary>
    private static void Reshuffle(GamePlayer myPlayer)
    {
        var everything = myPlayer.HandCardSlugs.Concat(myPlayer.DrawPileSlugs).Concat(myPlayer.DiscardSlugs).ToArray();
        Random.Shared.Shuffle(everything);
        myPlayer.HandCardSlugs = [];
        myPlayer.DiscardSlugs = [];
        myPlayer.DrawPileSlugs = [.. everything];
        RedrawToFive(myPlayer);
    }

    /// <summary>
    /// The knight that has the turn. After the move (Recover and Discard phases) it is the knight that just moved. Otherwise it is the knight
    /// furthest back; if several are on the same tile (only the start tile can hold more than one), the one that arrived there
    /// most recently goes first. Knights on the end tile have finished and never move again. Null before the game has
    /// started, or once every knight has reached the endTile.
    /// </summary>
    public static (GamePlayer Player, CharacterPick Pick)? NextKnight(Game game)
    {
        if (game.Status != GameStatus.Started) return null;
        var knights = new List<(GamePlayer Player, CharacterPick Pick)>();

        foreach (var player in game.Players)
            knights.AddRange(player.Picks.Select(pick => (player, pick)));

        if (game.TurnPhase != TurnPhase.Move && knights.FirstOrDefault(knight => knight.Pick.CharacterSlug == game.TurnKnight) is { Pick: not null } mover)

            return mover;
        var endTile = game.BoardBiomes.Count + 1;
        var waiting = knights.Where(knight => knight.Pick.Position < endTile).ToList();

        if (waiting.Count == 0) return null;

        return waiting.OrderBy(knight => knight.Pick.Position).ThenByDescending(knight => knight.Pick.Arrival).ThenBy(knight => knight.Pick.Id).First();
    }

    private async Task<(Game Game, GamePlayer MyPlayer)> RequireRunningAsync(string userId, CancellationToken cancellationToken)
    {
        var game = await GetOrCreateCurrentAsync(cancellationToken);
        var myPlayer = game.Players.FirstOrDefault(player => player.UserId == userId);

        if (game.Status != GameStatus.Started || myPlayer is null) throw new GameRuleException("There is no game running for you.");

        return (game, myPlayer);
    }

    /// <summary>The card for each slug listed, so two wounds count twice.</summary>
    private async Task<List<ActionCard>> CardsAsync(IReadOnlyList<string> slugs, CancellationToken cancellationToken) =>
        InOrder(slugs,
        [
            .. await database.ActionCards.AsNoTracking().Where(card => slugs.Contains(card.Slug)).ToListAsync(cancellationToken),
            .. Companions.All.Where(companion => slugs.Contains(companion.Slug)).Select(companion => companion.ToCard()),
        ]);

    /// <summary>Throws unless the hand holds every card listed, as many copies as are listed.</summary>
    private static void RequireInHand(GamePlayer myPlayer, IReadOnlyList<string> slugs)
    {
        var ready = myPlayer.Companions.Except(myPlayer.UsedCompanions);
        var held = myPlayer.HandCardSlugs.Concat(ready).ToList();

        if (slugs.GroupBy(slug => slug).Any(group => held.Count(slug => slug == group.Key) < group.Count()))

            throw new GameRuleException(NotInHandMessage);
    }

    /// <summary>Moves the cards from the hand to the discard pile. They must all be in the hand.</summary>
    private static void Discard(GamePlayer myPlayer, IReadOnlyList<string> slugs)
    {
        RequireInHand(myPlayer, slugs);
        // A companion played is used up for the map; it never goes to the discard pile.
        var companions = slugs.Where(myPlayer.Companions.Contains).ToList();
        myPlayer.UsedCompanions = [.. myPlayer.UsedCompanions, .. companions];
        slugs = slugs.Except(companions).ToList();

        foreach (var group in slugs.GroupBy(slug => slug))
            myPlayer.HandCardSlugs = RemoveFirst(myPlayer.HandCardSlugs, group.Key, group.Count());
        myPlayer.DiscardSlugs = [.. myPlayer.DiscardSlugs, .. slugs];
    }

    /// <summary>Draws from the deck until the hand has 5 cards. A hand of 5 or more draws nothing; an empty deck draws nothing.</summary>
    private static void RedrawToFive(GamePlayer myPlayer)
    {
        var drawn = Math.Min(Math.Max(0, HandDealer.StartingHandSize - myPlayer.HandCardSlugs.Count), myPlayer.DrawPileSlugs.Count);
        myPlayer.HandCardSlugs = [.. myPlayer.HandCardSlugs, .. myPlayer.DrawPileSlugs.Take(drawn)];
        myPlayer.DrawPileSlugs = myPlayer.DrawPileSlugs.Skip(drawn).ToList();
    }

    /// <summary>The hand, the number of cards left to draw, and the discard pile. Empty if the game hasn't started.</summary>
    public async Task<HandState> GetHandStateAsync(string userId, CancellationToken cancellationToken = default)
    {
        var game = await GetOrCreateCurrentAsync(cancellationToken);
        var myPlayer = game.Players.FirstOrDefault(player => player.UserId == userId);

        if (game.Status != GameStatus.Started || myPlayer is null) return new HandState([], 0, []);

        var wanted = myPlayer.HandCardSlugs.Concat(myPlayer.DiscardSlugs).Distinct().ToList();
        var cards = await database.ActionCards.AsNoTracking().Where(card => wanted.Contains(card.Slug)).ToListAsync(cancellationToken);

        return new HandState(InOrder(myPlayer.HandCardSlugs, cards), myPlayer.DrawPileSlugs.Count, InOrder(myPlayer.DiscardSlugs, cards),
            myPlayer.Companions.Select(slug => ToCompanionState(slug, !myPlayer.UsedCompanions.Contains(slug))).ToList());
    }

    /// <summary>The cards for each slug, in the order of the slugs (a slug may appear more than once, like Wound).</summary>
    private static List<ActionCard> InOrder(IEnumerable<string> slugs, IReadOnlyList<ActionCard> cards)
    {
        var bySlug = cards.ToDictionary(card => card.Slug);

        return slugs.Select(slug => bySlug[slug]).ToList();
    }

    private static CompanionState ToCompanionState(string slug, bool ready)
    {
        var companion = Companions.Find(slug)!;

        return new CompanionState(companion.ToCard(), companion.Cost, ready);
    }

    private static bool AllReady(Game game) =>
        game.Players.Count > 0 && game.Players.All(player => player.Picks.Count == HeroesPerPlayer);

    private static void RequireLobby(Game game, string message)
    {
        if (game.Status != GameStatus.Lobby) throw new GameRuleException(message);
    }

    private async Task SaveAsync(string conflictMessage, CancellationToken cancellationToken)
    {
        try
        {
            await database.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException)
        {
            throw new GameRuleException(conflictMessage);
        }
    }

    private static GameState ToState(Game game, string userId)
    {
        var players = game.Players.OrderBy(player => player.JoinedUtc).ThenBy(player => player.Id).ToList();
        var joined = players.Any(player => player.UserId == userId);

        return new GameState(
            game.Id,
            game.Status.ToString().ToLowerInvariant(),
            joined,
            userId,
            MaxPlayers,
            game.Status == GameStatus.Lobby && joined && AllReady(game),
            ToPlayerStates(players, userId),
            ToCharacterStates(players),
            ToPath(game.RouteBiomes),
            ToBoard(game.BoardBiomes, game.BoardTokens),
            ToTurn(game),
            null,
            game.CompanionOffer.Select(slug => ToCompanionState(slug, true)).ToArray(),
            QuestEvents.Find(game.CurrentEvent));
    }

    private static PlayerState[] ToPlayerStates(List<GamePlayer> players, string userId) =>
        players.Select((player, seat) => new PlayerState(
            player.UserId, player.User.UserName ?? "", player.UserId == userId, seat,
            player.Picks.OrderBy(pick => pick.PickedUtc).Select(pick => pick.CharacterSlug).ToArray(),
            player.Picks.Count == HeroesPerPlayer,
            player.Picks.ToDictionary(pick => pick.CharacterSlug, pick => pick.Position),
            LootByName(player.Loot),
            player.Renown)).ToArray();

    /// <summary>Every hero, with the user that chose it (if anyone has).</summary>
    private static CharacterState[] ToCharacterStates(List<GamePlayer> players)
    {
        var owners = new Dictionary<string, string>();

        foreach (var player in players)
            foreach (var pick in player.Picks)
                owners[pick.CharacterSlug] = player.UserId;

        return Characters.All.Select(hero => new CharacterState(
            hero.Slug, hero.Name, hero.Gender, hero.Epithet, hero.Focus, owners.GetValueOrDefault(hero.Slug))).ToArray();
    }

    /// <summary>The Loot held, by name, with a zero for every kind not held.</summary>
    private static Dictionary<string, int> LootByName(int[] loot)
    {
        var byName = new Dictionary<string, int>();

        for (var kind = 0; kind < LootRules.KindCount; kind++)
            byName[LootRules.NameOf(kind)] = loot.ElementAtOrDefault(kind);

        return byName;
    }

    private static TurnState? ToTurn(Game game) =>
        NextKnight(game) is { } next
            ? new TurnState(next.Player.UserId, next.Pick.CharacterSlug, game.TurnPhase.ToString().ToLowerInvariant())
            : null;

    /// <summary>Overlapping pairs of the route: Plains, Hills, Forest, Swamp, Wasteland gives Plains+Hills, Hills+Forest, Forest+Swamp, Swamp+Wasteland.</summary>
    public static PathTileState[] ToPath(IReadOnlyList<string> route)
    {
        var biomes = ToBiomes(route);

        return biomes.Zip(biomes.Skip(1), (from, to) => new PathTileState(from, to)).ToArray();
    }

    public static BoardTileState[] ToBoard(IReadOnlyList<string> stored, IReadOnlyList<string>? tokens = null)
    {
        var board = new List<BoardTileState>();

        for (var index = 0; index < stored.Count; index++)
        {
            var tile = BoardTile.Parse(stored[index]);

            if (Biomes.Find(tile.Biome) is not { } biome) continue;
            var hasToken = tokens is not null && index < tokens.Count && tokens[index] != "";
            board.Add(new BoardTileState(ToBiomeState(biome), tile.Content, MoveCosts.For(biome, tile.Content), hasToken ? tokens![index] : null));
        }

        return board.ToArray();
    }

    public static BiomeState[] ToBiomes(IReadOnlyList<string> keys) =>
        keys.Select(Biomes.Find).OfType<Biome>().Select(ToBiomeState).ToArray();

    private static BiomeState ToBiomeState(Biome biome) =>
        new(biome.Key, biome.Name, biome.Tier.ToString().ToLowerInvariant(), LootRules.NameOf(biome.Primary), LootRules.NameOf(biome.Secondary));
}

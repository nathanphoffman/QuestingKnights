using Microsoft.EntityFrameworkCore;
using QuestingKnights.Api.Data;
using QuestingKnights.Api.Models;

namespace QuestingKnights.Api.Services;

/// <summary>A broken game rule (e.g. picking a third hero). Shown to the player as a message.</summary>
public class GameRuleException(string message) : Exception(message);

/// <summary>Positions are by hero (0 is the start tile). Resources are by Loot name, e.g. "camlann".</summary>
public record PlayerState(
    string UserId, string UserName, bool IsMe, int Seat, string[] Heroes, bool Ready,
    IReadOnlyDictionary<string, int> Positions, IReadOnlyDictionary<string, int> Resources);
public record CharacterState(string Slug, string Name, string Gender, string Epithet, string Focus, string? TakenBy);
public record BiomeState(string Key, string Name, string Tier, string Primary, string Secondary);

/// <summary>One tile of the path map: a biome and the one after it. The last biome has no tile of its own.</summary>
public record PathTileState(BiomeState From, BiomeState To);

/// <summary>One board tile: its biome and what it holds (primary, secondary, or a site such as town).</summary>
public record BoardTileState(BiomeState Biome, string Content, int Cost, string? Token);
public record GameState(
    Guid Id, string Status, bool Joined, string MyUserId, int MaxPlayers, bool CanStart,
    PlayerState[] Players, CharacterState[] Characters, PathTileState[] Path, BoardTileState[] Board, TurnState? Turn);

/// <summary>Whose knight has the turn and what phase it is in ("move", "recover" or "discard"). Null until the game starts, or once every knight has reached the end.</summary>
public record TurnState(string UserId, string Hero, string Phase);

/// <summary>A player's cards: the hand, how many are left to draw, and the discard pile (oldest first).</summary>
/// <summary>What a confirmed move did: the new game and hand, and the Loot the knight collected on landing.</summary>
public record MoveResult(GameState Game, HandState Hand, string[] Gained);

public record HandState(IReadOnlyList<ActionCard> Cards, int DrawCount, IReadOnlyList<ActionCard> Discard);

public static class HandDealer
{
    public const int StartingHandSize = 5;

    /// <summary>Picks `size` different cards at random from the pool (or the whole pool if it is smaller).</summary>
    public static List<T> Deal<T>(IEnumerable<T> pool, int size, Random rng)
    {
        var cards = pool.ToArray();
        rng.Shuffle(cards);

        return cards.Take(size).ToList();
    }
}

public class GameService(AppDbContext db)
{
    public const int MaxPlayers = 5;
    public const int HeroesPerPlayer = 2;

    private IQueryable<Game> ActiveGames() => db.Games
        .Include(g => g.Players).ThenInclude(p => p.User)
        .Include(g => g.Players).ThenInclude(p => p.Picks)
        .AsSplitQuery();

    /// <summary>The game everyone is in right now. Starts a fresh lobby if there is none.</summary>
    public async Task<Game> GetOrCreateCurrentAsync(CancellationToken ct = default)
    {
        var game = await ActiveGames().FirstOrDefaultAsync(g => g.IsActive == true, ct);

        if (game is not null) return game;

        db.Games.Add(new Game { Id = Guid.NewGuid() });

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            // Someone else created the lobby at the same moment; use theirs.
        }

        db.ChangeTracker.Clear();

        return await ActiveGames().FirstAsync(g => g.IsActive == true, ct);
    }

    public async Task<GameState> GetStateAsync(string userId, CancellationToken ct = default) =>
        ToState(await GetOrCreateCurrentAsync(ct), userId);

    public async Task JoinAsync(string userId, CancellationToken ct = default)
    {
        var game = await GetOrCreateCurrentAsync(ct);

        if (game.Players.Any(p => p.UserId == userId)) return;
        RequireLobby(game, "This game has already started.");

        if (game.Players.Count >= MaxPlayers) throw new GameRuleException("The game is full.");

        db.GamePlayers.Add(new GamePlayer { GameId = game.Id, UserId = userId });
        await SaveAsync("You are already in this game.", ct);
    }

    /// <summary>Leave the lobby. Your picks are released for others.</summary>
    public async Task LeaveAsync(string userId, CancellationToken ct = default)
    {
        var game = await GetOrCreateCurrentAsync(ct);
        RequireLobby(game, "The game has started. End it to leave.");
        var me = game.Players.FirstOrDefault(p => p.UserId == userId);

        if (me is null) return;
        db.GamePlayers.Remove(me); // picks go with it
        await db.SaveChangesAsync(ct);
    }

    public async Task PickAsync(string userId, string slug, CancellationToken ct = default)
    {
        var game = await GetOrCreateCurrentAsync(ct);
        RequireLobby(game, "Heroes can only be chosen before the game starts.");
        var me = game.Players.FirstOrDefault(p => p.UserId == userId) ?? throw new GameRuleException("Join the game first.");
        var hero = Characters.Find(slug) ?? throw new GameRuleException("Unknown hero.");

        if (me.Picks.Any(p => p.CharacterSlug == slug)) return;
        var taken = game.Players.FirstOrDefault(p => p.Picks.Any(c => c.CharacterSlug == slug));

        if (taken is not null) throw new GameRuleException($"{hero.Name} is already chosen by {taken.User.UserName}.");

        if (me.Picks.Count >= HeroesPerPlayer)

            throw new GameRuleException($"You already have {HeroesPerPlayer} heroes. Put one back first.");

        db.CharacterPicks.Add(new CharacterPick { GameId = game.Id, GamePlayerId = me.Id, CharacterSlug = slug });
        await SaveAsync($"Someone just chose {hero.Name}.", ct);
    }

    public async Task UnpickAsync(string userId, string slug, CancellationToken ct = default)
    {
        var game = await GetOrCreateCurrentAsync(ct);
        RequireLobby(game, "Heroes can only be changed before the game starts.");
        var pick = game.Players.FirstOrDefault(p => p.UserId == userId)?.Picks.FirstOrDefault(c => c.CharacterSlug == slug);

        if (pick is null) return;
        db.CharacterPicks.Remove(pick);
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Starts the game once everyone has chosen their heroes, and deals each player a hand.</summary>
    public async Task StartAsync(string userId, CancellationToken ct = default)
    {
        var game = await GetOrCreateCurrentAsync(ct);
        RequireLobby(game, "The game has already started.");

        if (game.Players.All(p => p.UserId != userId)) throw new GameRuleException("Join the game first.");

        if (!AllReady(game)) throw new GameRuleException($"Every player needs to choose {HeroesPerPlayer} heroes first.");

        // Not hero-specific yet: everyone gets their own shuffled deck of the sample action cards.
        // The top five are the hand and the rest wait to be drawn.
        var pool = await db.ActionCards.Where(c => c.Variant != CardVariant.Wound).Select(c => c.Slug).ToListAsync(ct);

        foreach (var player in game.Players)
        {
            var deck = HandDealer.Deal(pool, pool.Count, Random.Shared);
            player.HandCardSlugs = deck.Take(HandDealer.StartingHandSize).ToList();
            player.DrawPileSlugs = deck.Skip(HandDealer.StartingHandSize).ToList();
            player.DiscardSlugs = [];
            player.Loot = new int[5];
        }

        game.RouteBiomes = PathGenerator.Roll(Random.Shared);
        game.BoardBiomes = PathGenerator.RollBoard(game.RouteBiomes, MaxPlayers - game.Players.Count, Random.Shared)
            .Select(t => t.ToString()).ToList();
        game.BoardTokens = PathGenerator.RollTokens(game.BoardBiomes.Count, Random.Shared);

        // Everyone starts on the start tile. Turns go in seat order: each player's first knight, then each player's second.
        var seated = game.Players.OrderBy(p => p.JoinedUtc).ThenBy(p => p.Id).ToList();

        for (var seat = 0; seat < seated.Count; seat++)

            foreach (var (knight, index) in seated[seat].Picks.OrderBy(c => c.PickedUtc).ThenBy(c => c.Id).Select((c, i) => (c, i)))
            {
                knight.Position = 0;
                knight.Arrival = -(index * seated.Count + seat);
            }

        game.Status = GameStatus.Started;
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Ends the current game for everyone. The next visit starts a fresh lobby.</summary>
    public async Task EndAsync(string userId, CancellationToken ct = default)
    {
        var game = await GetOrCreateCurrentAsync(ct);

        if (game.Players.All(p => p.UserId != userId)) throw new GameRuleException("Only players in the game can end it.");
        game.Status = GameStatus.Finished;
        game.IsActive = null;
        await db.SaveChangesAsync(ct);
    }

    /// <summary>The player's hand, in order. Empty if the game hasn't started or they aren't in it.</summary>
    public async Task<IReadOnlyList<ActionCard>> GetHandAsync(string userId, CancellationToken ct = default)
    {
        var game = await GetOrCreateCurrentAsync(ct);
        var me = game.Players.FirstOrDefault(p => p.UserId == userId);

        if (game.Status != GameStatus.Started || me is null) return [];

        var cards = await db.ActionCards.AsNoTracking().Where(c => me.HandCardSlugs.Contains(c.Slug)).ToListAsync(ct);

        return me.HandCardSlugs.Select(s => cards.First(c => c.Slug == s)).ToList();
    }

    /// <summary>
    /// Uses up cards from the hand: they go to the discard pile, then the player draws back up to 5 from the deck.
    /// A hand already at 5 or more draws nothing. If the deck runs out the hand just stays smaller;
    /// the deck never reshuffles on its own.
    /// </summary>
    public async Task SpendAsync(string userId, IReadOnlyList<string> slugs, CancellationToken ct = default)
    {
        var (_, me) = await RequireRunningAsync(userId, ct);
        Discard(me, slugs);
        RedrawToFive(me);
        await db.SaveChangesAsync(ct);
    }

    /// <summary>
    /// The first half of a turn: Move, then the Action. Only the knight furthest back can move, and only forward.
    /// There are three kinds of move:
    /// <list type="bullet">
    /// <item>Paid: the cards played pay (a Move card is worth what it says, any other card 1) for 1 per space forward plus the
    /// Move cost of the tile. The cards are discarded and the knight takes the tile's Loot (its own resource, if it is a
    /// resource tile) and the random token on it, if nobody has taken it.</item>
    /// <item>Wander: no cards at all. The knight can go to any open tile ahead, but only takes the random token. It takes no
    /// tile action. It still takes up the tile, so nobody else can land there.</item>
    /// <item>The end tile: free from anywhere. The action there is a full reshuffle: hand, discard pile and deck are shuffled
    /// together and a new hand of 5 is drawn. Any number of knights can be there.</item>
    /// </list>
    /// Then the turn waits in the Discard phase until <see cref="EndTurnAsync"/>. Returns the Loot kept (over 5 is lost).
    /// </summary>
    public async Task<string[]> MoveAsync(string userId, string hero, int tile, IReadOnlyList<string> slugs, CancellationToken ct = default)
    {
        var (game, me) = await RequireRunningAsync(userId, ct);

        if (game.TurnPhase != TurnPhase.Move) throw new GameRuleException("Finish your turn first: recover, discard, then end it.");
        var knight = me.Picks.FirstOrDefault(p => p.CharacterSlug == hero) ?? throw new GameRuleException("That is not one of your knights.");
        var next = NextKnight(game);

        if (next is null || next.Value.Pick.CharacterSlug != hero)

            throw new GameRuleException(next is { } n && n.Player.UserId == userId
                ? $"{Characters.Find(n.Pick.CharacterSlug)?.Name} is furthest back, so that knight moves next."
                : $"It is not your turn: {next?.Player.User.UserName}'s {Characters.Find(next?.Pick.CharacterSlug ?? "")?.Name} moves next.");

        var board = game.BoardBiomes.Select(BoardTile.Parse).ToList();
        var end = board.Count + 1;

        if (tile < 1 || tile > end) throw new GameRuleException("There is no such tile.");

        if (tile <= knight.Position) throw new GameRuleException("Knights only move forward.");

        var kept = new List<string>();

        if (tile == end)
        {
            // The end tile: free from anywhere. The cards played, if any, are not used.
            knight.Position = tile;
            Reshuffle(me);
        }
        else
        {
            if (game.Players.SelectMany(p => p.Picks).Any(c => c != knight && c.Position == tile))

                throw new GameRuleException("Another knight is standing on that tile.");
            var landed = board[tile - 1];
            var biome = Biomes.Find(landed.Biome) ?? throw new GameRuleException("That tile is not on the board.");
            var gains = new List<string>();

            if (slugs.Count > 0)
            {
                var played = await db.ActionCards.AsNoTracking().Where(c => slugs.Contains(c.Slug)).ToListAsync(ct);

                if (slugs.Distinct().Count() != slugs.Count || played.Count != slugs.Count || slugs.Any(s => !me.HandCardSlugs.Contains(s)))

                    throw new GameRuleException("Those cards are not all in your hand.");
                var cost = tile - knight.Position + MoveCosts.For(biome, landed.Content);
                var available = played.Sum(MoveRules.ValueOf);

                if (available < cost) throw new GameRuleException($"That move costs {cost} but the cards played give {available}.");

                Discard(me, slugs); // Move: pay with the cards.

                if (LootRules.FromTile(biome, landed.Content) is { } own) gains.Add(own); // Action: the tile's own resource first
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
            var (loot, taken) = LootRules.Add(me.Loot, gains);
            me.Loot = loot;
            kept.AddRange(taken);
        }

        knight.Arrival = game.Players.SelectMany(p => p.Picks).Max(c => c.Arrival) + 1;
        game.TurnPhase = TurnPhase.Recover;
        game.TurnKnight = hero;
        await db.SaveChangesAsync(ct);

        return [.. kept];
    }

    /// <summary>
    /// The Recover phase, after the move. Play Recover cards and pool their values, then spend the points one way: draw that
    /// many cards from the deck, or remove that many wounds (from the hand first, then the discard pile) to the Scar pile.
    /// The cards played are discarded. Only Recover cards count (a card played sideways can't be Recover). Mode "skip" with no
    /// cards moves on without recovering. Only the player whose turn it is. Moves the turn on to the Discard phase.
    /// </summary>
    public async Task RecoverAsync(string userId, IReadOnlyList<string> slugs, string mode, CancellationToken ct = default)
    {
        var (game, me) = await RequireRunningAsync(userId, ct);

        if (game.TurnPhase != TurnPhase.Recover || me.Picks.All(p => p.CharacterSlug != game.TurnKnight))

            throw new GameRuleException("It is not time to recover: move first.");

        if (mode == "skip")
        {
            if (slugs.Count > 0) throw new GameRuleException("Skip recovering without any cards.");
        }
        else
        {
            if (mode != "draw" && mode != "wounds") throw new GameRuleException("Recover to draw cards or to remove wounds.");

            if (slugs.Count == 0) throw new GameRuleException("Play at least one Recover card.");

            if (slugs.Distinct().Count() != slugs.Count || slugs.Any(s => !me.HandCardSlugs.Contains(s)))

                throw new GameRuleException("Those cards are not all in your hand.");
            var played = await db.ActionCards.AsNoTracking().Where(c => slugs.Contains(c.Slug)).ToListAsync(ct);

            if (played.Any(c => c.Effects.All(e => e.Type != ActionType.Recover)))

                throw new GameRuleException("Only Recover cards can be played to recover.");
            var points = played.Sum(c => c.Effects.Where(e => e.Type == ActionType.Recover).Sum(e => e.Value));

            if (mode == "wounds")
            {
                var inHand = me.HandCardSlugs.Count(s => s == WoundSlug);
                var inDiscard = me.DiscardSlugs.Count(s => s == WoundSlug);

                if (inHand + inDiscard == 0) throw new GameRuleException("There are no wounds to remove.");
                Discard(me, slugs);
                var fromHand = Math.Min(points, inHand);
                var fromDiscard = Math.Min(points - fromHand, inDiscard);
                me.HandCardSlugs = RemoveFirst(me.HandCardSlugs, WoundSlug, fromHand);
                me.DiscardSlugs = RemoveFirst(me.DiscardSlugs, WoundSlug, fromDiscard);
                game.Scars += fromHand + fromDiscard;
            }
            else
            {
                Discard(me, slugs);
                var drawn = Math.Min(points, me.DrawPileSlugs.Count);
                me.HandCardSlugs = [.. me.HandCardSlugs, .. me.DrawPileSlugs.Take(drawn)];
                me.DrawPileSlugs = me.DrawPileSlugs.Skip(drawn).ToList();
            }
        }

        game.TurnPhase = TurnPhase.Discard;
        await db.SaveChangesAsync(ct);
    }

    private const string WoundSlug = "wound";

    /// <summary>The list without the first <paramref name="count"/> copies of <paramref name="slug"/>.</summary>
    private static List<string> RemoveFirst(IEnumerable<string> list, string slug, int count)
    {
        var result = new List<string>();

        foreach (var s in list)
        {
            if (s == slug && count > 0) count--;
            else result.Add(s);
        }

        return result;
    }

    /// <summary>
    /// The second half of a turn: discard any cards you like (none is fine), then the hand is drawn back up to 5 and the turn
    /// ends, so the knight furthest back moves next. Only the player whose turn it is, and only after their move.
    /// </summary>
    public async Task EndTurnAsync(string userId, IReadOnlyList<string> discardSlugs, CancellationToken ct = default)
    {
        var (game, me) = await RequireRunningAsync(userId, ct);

        if (game.TurnPhase != TurnPhase.Discard || me.Picks.All(p => p.CharacterSlug != game.TurnKnight))

            throw new GameRuleException("It is not time to end your turn: move first.");

        if (discardSlugs.Count > 0) Discard(me, discardSlugs);
        RedrawToFive(me);
        game.TurnPhase = TurnPhase.Move;
        game.TurnKnight = null;
        await db.SaveChangesAsync(ct);
    }

    /// <summary>
    /// The full reshuffle at the end tile: the hand, the discard pile and the deck are shuffled together into a new deck,
    /// and a new hand of 5 is drawn from it.
    /// </summary>
    private static void Reshuffle(GamePlayer me)
    {
        var everything = me.HandCardSlugs.Concat(me.DrawPileSlugs).Concat(me.DiscardSlugs).ToArray();
        Random.Shared.Shuffle(everything);
        me.HandCardSlugs = [];
        me.DiscardSlugs = [];
        me.DrawPileSlugs = [.. everything];
        RedrawToFive(me);
    }

    /// <summary>
    /// The knight that has the turn. After the move (Recover and Discard phases) it is the knight that just moved. Otherwise it is the knight
    /// furthest back; if several are on the same tile (only the start tile can hold more than one), the one that arrived there
    /// most recently goes first. Knights on the end tile have finished and never move again. Null before the game has
    /// started, or once every knight has reached the end.
    /// </summary>
    public static (GamePlayer Player, CharacterPick Pick)? NextKnight(Game game)
    {
        if (game.Status != GameStatus.Started) return null;
        var knights = game.Players.SelectMany(p => p.Picks.Select(c => (Player: p, Pick: c))).ToList();

        if (game.TurnPhase != TurnPhase.Move && knights.FirstOrDefault(k => k.Pick.CharacterSlug == game.TurnKnight) is { Pick: not null } mover)

            return mover;
        var end = game.BoardBiomes.Count + 1;
        var waiting = knights.Where(k => k.Pick.Position < end).ToList();

        if (waiting.Count == 0) return null;

        return waiting.OrderBy(k => k.Pick.Position).ThenByDescending(k => k.Pick.Arrival).ThenBy(k => k.Pick.Id).First();
    }

    private async Task<(Game Game, GamePlayer Me)> RequireRunningAsync(string userId, CancellationToken ct)
    {
        var game = await GetOrCreateCurrentAsync(ct);
        var me = game.Players.FirstOrDefault(p => p.UserId == userId);

        if (game.Status != GameStatus.Started || me is null) throw new GameRuleException("There is no game running for you.");

        return (game, me);
    }

    /// <summary>Moves the cards from the hand to the discard pile. They must all be in the hand, once each.</summary>
    private static void Discard(GamePlayer me, IReadOnlyList<string> slugs)
    {
        if (slugs.Count == 0) throw new GameRuleException("Pick at least one card.");

        if (slugs.Distinct().Count() != slugs.Count || slugs.Any(s => !me.HandCardSlugs.Contains(s)))

            throw new GameRuleException("Those cards are not all in your hand.");
        me.HandCardSlugs = me.HandCardSlugs.Where(s => !slugs.Contains(s)).ToList();
        me.DiscardSlugs = [.. me.DiscardSlugs, .. slugs];
    }

    /// <summary>Draws from the deck until the hand has 5 cards. A hand of 5 or more draws nothing; an empty deck draws nothing.</summary>
    private static void RedrawToFive(GamePlayer me)
    {
        var drawn = Math.Min(Math.Max(0, HandDealer.StartingHandSize - me.HandCardSlugs.Count), me.DrawPileSlugs.Count);
        me.HandCardSlugs = [.. me.HandCardSlugs, .. me.DrawPileSlugs.Take(drawn)];
        me.DrawPileSlugs = me.DrawPileSlugs.Skip(drawn).ToList();
    }

    /// <summary>The hand, the number of cards left to draw, and the discard pile. Empty if the game hasn't started.</summary>
    public async Task<HandState> GetHandStateAsync(string userId, CancellationToken ct = default)
    {
        var game = await GetOrCreateCurrentAsync(ct);
        var me = game.Players.FirstOrDefault(p => p.UserId == userId);

        if (game.Status != GameStatus.Started || me is null) return new HandState([], 0, []);

        var wanted = me.HandCardSlugs.Concat(me.DiscardSlugs).Distinct().ToList();
        var cards = await db.ActionCards.AsNoTracking().Where(c => wanted.Contains(c.Slug)).ToListAsync(ct);

        return new HandState(
            me.HandCardSlugs.Select(s => cards.First(c => c.Slug == s)).ToList(),
            me.DrawPileSlugs.Count,
            me.DiscardSlugs.Select(s => cards.First(c => c.Slug == s)).ToList());
    }

    private static bool AllReady(Game game) =>
        game.Players.Count > 0 && game.Players.All(p => p.Picks.Count == HeroesPerPlayer);

    private static void RequireLobby(Game game, string message)
    {
        if (game.Status != GameStatus.Lobby) throw new GameRuleException(message);
    }

    private async Task SaveAsync(string conflictMessage, CancellationToken ct)
    {
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            throw new GameRuleException(conflictMessage);
        }
    }

    private static GameState ToState(Game game, string userId)
    {
        var players = game.Players.OrderBy(p => p.JoinedUtc).ThenBy(p => p.Id).ToList();
        var owner = players
            .SelectMany(p => p.Picks.Select(c => (c.CharacterSlug, p.UserId)))
            .ToDictionary(x => x.CharacterSlug, x => x.UserId);

        return new GameState(
            game.Id,
            game.Status.ToString().ToLowerInvariant(),
            players.Any(p => p.UserId == userId),
            userId,
            MaxPlayers,
            game.Status == GameStatus.Lobby && players.Any(p => p.UserId == userId) && AllReady(game),
            players.Select((p, i) => new PlayerState(
                p.UserId, p.User.UserName ?? "", p.UserId == userId, i,
                p.Picks.OrderBy(c => c.PickedUtc).Select(c => c.CharacterSlug).ToArray(),
                p.Picks.Count == HeroesPerPlayer,
                p.Picks.ToDictionary(c => c.CharacterSlug, c => c.Position),
                Enumerable.Range(0, 5).ToDictionary(LootRules.NameOf, k => p.Loot.ElementAtOrDefault(k)))).ToArray(),
            Characters.All.Select(c => new CharacterState(
                c.Slug, c.Name, c.Gender, c.Epithet, c.Focus, owner.GetValueOrDefault(c.Slug))).ToArray(),
            ToPath(game.RouteBiomes),
            ToBoard(game.BoardBiomes, game.BoardTokens),
            NextKnight(game) is { } next ? new TurnState(next.Player.UserId, next.Pick.CharacterSlug, game.TurnPhase.ToString().ToLowerInvariant()) : null);
    }

    /// <summary>Overlapping pairs of the route: Plains, Hills, Forest, Swamp, Wasteland gives Plains+Hills, Hills+Forest, Forest+Swamp, Swamp+Wasteland.</summary>
    public static PathTileState[] ToPath(IReadOnlyList<string> route)
    {
        var biomes = ToBiomes(route);

        return biomes.Zip(biomes.Skip(1), (from, to) => new PathTileState(from, to)).ToArray();
    }

    public static BoardTileState[] ToBoard(IReadOnlyList<string> stored, IReadOnlyList<string>? tokens = null) =>
        stored.Select((s, i) => (Tile: BoardTile.Parse(s), Token: tokens is not null && i < tokens.Count && tokens[i] != "" ? tokens[i] : null))
            .Select(x => (x.Tile, x.Token, Biome: Biomes.Find(x.Tile.Biome)))
            .Where(x => x.Biome is not null)
            .Select(x => new BoardTileState(ToBiomes([x.Tile.Biome])[0], x.Tile.Content, MoveCosts.For(x.Biome!, x.Tile.Content), x.Token)).ToArray();

    public static BiomeState[] ToBiomes(IReadOnlyList<string> keys) =>
        keys.Select(Biomes.Find).OfType<Biome>().Select(b =>
            new BiomeState(b.Key, b.Name, b.Tier.ToString().ToLowerInvariant(),
                b.Primary.ToString().ToLowerInvariant(), b.Secondary.ToString().ToLowerInvariant())).ToArray();
}

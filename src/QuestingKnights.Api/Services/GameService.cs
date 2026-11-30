using Microsoft.EntityFrameworkCore;
using QuestingKnights.Api.Data;
using QuestingKnights.Api.Models;

namespace QuestingKnights.Api.Services;

/// <summary>A broken game rule (e.g. picking a third hero). Shown to the player as a message.</summary>
public class GameRuleException(string message) : Exception(message);

public record PlayerState(string UserId, string UserName, bool IsMe, int Seat, string[] Heroes, bool Ready);
public record CharacterState(string Slug, string Name, string Gender, string Epithet, string Focus, string? TakenBy);
public record BiomeState(string Key, string Name, string Tier, string Primary, string Secondary);
/// <summary>One tile of the path map: a biome and the one after it. The last biome has no tile of its own.</summary>
public record PathTileState(BiomeState From, BiomeState To);
/// <summary>One board tile: its biome and what it holds (primary, secondary, or a site such as town).</summary>
public record BoardTileState(BiomeState Biome, string Content, int Cost);
public record GameState(
    Guid Id, string Status, bool Joined, string MyUserId, int MaxPlayers, bool CanStart,
    PlayerState[] Players, CharacterState[] Characters, PathTileState[] Path, BoardTileState[] Board);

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

        // Not hero-specific yet: everyone gets a random hand from the sample action cards.
        var pool = await db.ActionCards.Where(c => c.Variant != CardVariant.Wound).Select(c => c.Slug).ToListAsync(ct);
        foreach (var player in game.Players)
            player.HandCardSlugs = HandDealer.Deal(pool, HandDealer.StartingHandSize, Random.Shared);

        game.RouteBiomes = PathGenerator.Roll(Random.Shared);
        game.BoardBiomes = PathGenerator.RollBoard(game.RouteBiomes, MaxPlayers - game.Players.Count, Random.Shared)
            .Select(t => t.ToString()).ToList();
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
                p.Picks.Count == HeroesPerPlayer)).ToArray(),
            Characters.All.Select(c => new CharacterState(
                c.Slug, c.Name, c.Gender, c.Epithet, c.Focus, owner.GetValueOrDefault(c.Slug))).ToArray(),
            ToPath(game.RouteBiomes),
            ToBoard(game.BoardBiomes));
    }

    /// <summary>Overlapping pairs of the route: Plains, Hills, Forest, Swamp, Wasteland gives Plains+Hills, Hills+Forest, Forest+Swamp, Swamp+Wasteland.</summary>
    public static PathTileState[] ToPath(IReadOnlyList<string> route)
    {
        var biomes = ToBiomes(route);
        return biomes.Zip(biomes.Skip(1), (from, to) => new PathTileState(from, to)).ToArray();
    }

    public static BoardTileState[] ToBoard(IReadOnlyList<string> stored) =>
        stored.Select(BoardTile.Parse)
            .Select(t => (Tile: t, Biome: Biomes.Find(t.Biome)))
            .Where(x => x.Biome is not null)
            .Select(x => new BoardTileState(ToBiomes([x.Tile.Biome])[0], x.Tile.Content, MoveCosts.For(x.Biome!, x.Tile.Content))).ToArray();

    public static BiomeState[] ToBiomes(IReadOnlyList<string> keys) =>
        keys.Select(Biomes.Find).OfType<Biome>().Select(b =>
            new BiomeState(b.Key, b.Name, b.Tier.ToString().ToLowerInvariant(),
                b.Primary.ToString().ToLowerInvariant(), b.Secondary.ToString().ToLowerInvariant())).ToArray();
}

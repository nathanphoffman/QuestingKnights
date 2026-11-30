using System.Runtime.InteropServices;

namespace QuestingKnights.Api.Models;

/// <summary>The five kinds of Loot. Each one powers one card type.</summary>
public enum LootKind { Albion, Camlann, Celyddon, Camelot, Avalon }

public enum BiomeTier { Easy, Middling, Ultra }

/// <summary>A kind of ground on the Quest. Primary and secondary are the Loot colours it is known for.</summary>
public record Biome(string Key, string Name, BiomeTier Tier, LootKind Primary, LootKind Secondary);

public static class Biomes
{
    public static readonly IReadOnlyList<Biome> All =
    [
        new("road", "Road", BiomeTier.Easy, LootKind.Camelot, LootKind.Celyddon),
        new("plains", "Plains", BiomeTier.Easy, LootKind.Celyddon, LootKind.Camelot),
        new("hills", "Hills", BiomeTier.Easy, LootKind.Albion, LootKind.Camlann),
        new("forest", "Forest", BiomeTier.Easy, LootKind.Camlann, LootKind.Avalon),
        new("coast", "Coast", BiomeTier.Easy, LootKind.Avalon, LootKind.Albion),

        new("desert", "Desert", BiomeTier.Middling, LootKind.Camelot, LootKind.Camlann),
        new("mountains", "Mountains", BiomeTier.Middling, LootKind.Albion, LootKind.Camelot),
        new("swamp", "Swamp", BiomeTier.Middling, LootKind.Celyddon, LootKind.Avalon),

        new("tundra", "Tundra", BiomeTier.Ultra, LootKind.Avalon, LootKind.Albion),
        new("wasteland", "Wasteland", BiomeTier.Ultra, LootKind.Camlann, LootKind.Celyddon),
    ];

    public static Biome? Find(string key) => All.FirstOrDefault(b => b.Key == key);

    /// <summary>The 3 site tiles each biome has (see draft_plan.md). The other 3 of its 6 tiles are resources.</summary>
    public static IReadOnlyList<string> SitesOf(string biomeKey) => Sites.GetValueOrDefault(biomeKey, []);

    private static readonly Dictionary<string, string[]> Sites = new()
    {
        ["road"] = [TileContent.Village, TileContent.Citizens, TileContent.Town],
        ["plains"] = [TileContent.Town, TileContent.Village, TileContent.Citizens],
        ["hills"] = [TileContent.Castle, TileContent.Hollows, TileContent.Citizens],
        ["forest"] = [TileContent.Citizens, TileContent.Town, TileContent.Hollows],
        ["coast"] = [TileContent.Village, TileContent.Citizens, TileContent.Castle],
        ["desert"] = [TileContent.Town, TileContent.Hollows, TileContent.Citizens],
        ["mountains"] = [TileContent.Castle, TileContent.Beasts, TileContent.Town],
        ["swamp"] = [TileContent.WitchTower, TileContent.Hollows, TileContent.Village],
        ["tundra"] = [TileContent.Beasts, TileContent.Village, TileContent.Town],
        ["wasteland"] = [TileContent.Castle, TileContent.Beasts, TileContent.WitchTower],
    };
}

/// <summary>What a board tile holds. Resource tiles carry a free Loot; the rest are sites.</summary>
public static class TileContent
{
    public const string Primary = "primary";
    public const string Secondary = "secondary";
    public const string Town = "town";
    public const string Village = "village";
    public const string Castle = "castle";
    public const string WitchTower = "witch-tower";
    public const string Citizens = "citizens";
    public const string Hollows = "hollows";
    public const string Beasts = "beasts";
}

/// <summary>
/// What it costs to move onto a tile, on top of 1 per space travelled (so a cost of 0 is just the distance). Every biome has its
/// own four numbers (see draft_plan.md), within its tier's range: easy 0-3, middling 1-4, ultra 2-5. A tile uses one of them by what it holds.
/// </summary>
public static class MoveCosts
{
    /// <summary>Costs for one biome: a secondary resource, a primary resource, a friendly site (Town, Village, Castle) and a fight or Witch Tower.</summary>
    private record BiomeCosts(int Secondary, int Primary, int Site, int Fight);

    private static readonly Dictionary<string, BiomeCosts> ByBiome = new()
    {
        ["road"] = new(0, 0, 1, 2),
        ["plains"] = new(0, 1, 1, 2),
        ["coast"] = new(0, 1, 2, 2),
        ["hills"] = new(1, 1, 2, 3),
        ["forest"] = new(1, 2, 2, 3),
        ["desert"] = new(1, 2, 2, 4),
        ["swamp"] = new(1, 2, 3, 3),
        ["mountains"] = new(2, 3, 3, 4),
        ["wasteland"] = new(2, 2, 3, 5),
        ["tundra"] = new(2, 3, 4, 5),
    };

    public static int For(Biome biome, string content)
    {
        var costs = ByBiome[biome.Key];

        return content switch
        {
            TileContent.Secondary => costs.Secondary,
            TileContent.Primary => costs.Primary,
            TileContent.Town or TileContent.Village or TileContent.Castle => costs.Site,
            _ => costs.Fight,
        };
    }
}

/// <summary>How the game counts and limits Loot.</summary>
public static class LootRules
{
    /// <summary>A player carries at most this many Loot in total.</summary>
    public const int MaxCarried = 5;

    public static int IndexOf(string name) => (int)Enum.Parse<LootKind>(name, ignoreCase: true);

    public static string NameOf(int index) => ((LootKind)index).ToString().ToLowerInvariant();

    /// <summary>The Loot a resource tile gives: its biome's primary or secondary Loot. Null for any other tile.</summary>
    public static string? FromTile(Biome biome, string content) => content switch
    {
        TileContent.Primary => biome.Primary.ToString().ToLowerInvariant(),
        TileContent.Secondary => biome.Secondary.ToString().ToLowerInvariant(),
        _ => null,
    };

    /// <summary>Adds Loot up to the limit. Returns the new holdings and the Loot that fitted (the rest is lost).</summary>
    public static (int[] Loot, List<string> Kept) Add(int[] loot, IEnumerable<string> gains)
    {
        var next = new int[5];
        loot.CopyTo(next, 0);
        var kept = new List<string>();

        foreach (var gain in gains)
        {
            if (next.Sum() >= MaxCarried) break;
            next[IndexOf(gain)]++;
            kept.Add(gain);
        }

        return (next, kept);
    }
}

/// <summary>What a card is worth when played for Move: a Move card counts what it says; any other card played sideways counts 1.</summary>
public static class MoveRules
{
    public static int ValueOf(ActionCard card) => card.Effects.FirstOrDefault(e => e.Type == ActionType.Move)?.Value ?? 1;
}

/// <summary>One tile of the board. Stored as "biome:content", e.g. "plains:town".</summary>
public record BoardTile(string Biome, string Content)
{
    public override string ToString() => $"{Biome}:{Content}";

    /// <summary>Reads a stored tile. Older games stored just the biome, which is treated as a primary resource tile.</summary>
    public static BoardTile Parse(string stored)
    {
        var parts = stored.Split(':', 2);

        return new BoardTile(parts[0], parts.Length > 1 ? parts[1] : TileContent.Primary);
    }
}

public static class PathGenerator
{
    public const int EasyCount = 3;
    public const int HardCount = 2;

    /// <summary>
    /// Rolls the biomes of a Quest: 3 different easy ones, then 2 different hard ones (Middling or Ultra),
    /// in that order. The map shows them as overlapping pairs, so 5 biomes make 4 tiles.
    /// </summary>
    public static List<string> Roll(Random rng)
    {
        var easy = Biomes.All.Where(b => b.Tier == BiomeTier.Easy).Select(b => b.Key).ToArray();
        var hard = Biomes.All.Where(b => b.Tier != BiomeTier.Easy).Select(b => b.Key).ToArray();
        rng.Shuffle(easy);
        rng.Shuffle(hard);

        return [.. easy.Take(EasyCount), .. hard.Take(HardCount)];
    }

    public const int TilesCutPerEmptySeat = 2;

    /// <summary>A random resource token for every board tile: a Loot name such as "camlann".</summary>
    public static List<string> RollTokens(int count, Random rng) =>
        Enumerable.Range(0, count).Select(_ => Enum.GetValues<LootKind>()[rng.Next(5)].ToString().ToLowerInvariant()).ToList();
    public const int MinBoardTiles = 4;

    /// <summary>
    /// The game board. Each of the Quest's first two biomes has 6 tiles: 2 primary resource, 1 secondary resource
    /// and its 3 sites. All 12 are shuffled together (so a biome can come several times in a row or be spread out).
    /// One random tile is removed, then 2 more for every empty seat (a seat nobody is playing), but never going
    /// below 4 tiles. With every seat full that leaves 11 tiles.
    /// </summary>
    public static List<BoardTile> RollBoard(IReadOnlyList<string> route, int emptySeats, Random rng)
    {
        if (route.Count < 2) return [];
        var tiles = route.Take(2)
            .SelectMany(biome => new[] { TileContent.Primary, TileContent.Primary, TileContent.Secondary }
                .Concat(Biomes.SitesOf(biome))
                .Select(content => new BoardTile(biome, content)))
            .ToList();
        rng.Shuffle(CollectionsMarshal.AsSpan(tiles));

        var cut = 1 + TilesCutPerEmptySeat * Math.Max(0, emptySeats);
        var keep = Math.Max(MinBoardTiles, tiles.Count - cut);

        while (tiles.Count > keep) tiles.RemoveAt(rng.Next(tiles.Count));

        return tiles;
    }
}

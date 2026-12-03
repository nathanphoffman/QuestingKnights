using System.Runtime.InteropServices;

namespace QuestingKnights.Api.Models;

/// <summary>The five kinds of Loot. Each one powers one card type.</summary>
public enum LootKind { Albion, Camlann, Celyddon, Camelot, Avalon }

public enum BiomeTier { Easy, Middling, Ultra }

/// <summary>A kind of ground on the Quest. Primary and secondary are the Loot colours it is known for.</summary>
public record Biome(string Key, string Name, BiomeTier Tier, LootKind Primary, LootKind Secondary);

/// <summary>The keys of the biomes, as stored in games and sent to the browser.</summary>
public static class BiomeKey
{
    public const string Road = "road";
    public const string Plains = "plains";
    public const string Hills = "hills";
    public const string Forest = "forest";
    public const string Coast = "coast";
    public const string Desert = "desert";
    public const string Mountains = "mountains";
    public const string Swamp = "swamp";
    public const string Tundra = "tundra";
    public const string Wasteland = "wasteland";
}

public static class Biomes
{
    public static readonly IReadOnlyList<Biome> All =
    [
        new(BiomeKey.Road, "Road", BiomeTier.Easy, LootKind.Camelot, LootKind.Celyddon),
        new(BiomeKey.Plains, "Plains", BiomeTier.Easy, LootKind.Celyddon, LootKind.Camelot),
        new(BiomeKey.Hills, "Hills", BiomeTier.Easy, LootKind.Albion, LootKind.Camlann),
        new(BiomeKey.Forest, "Forest", BiomeTier.Easy, LootKind.Camlann, LootKind.Avalon),
        new(BiomeKey.Coast, "Coast", BiomeTier.Easy, LootKind.Avalon, LootKind.Albion),

        new(BiomeKey.Desert, "Desert", BiomeTier.Middling, LootKind.Camelot, LootKind.Camlann),
        new(BiomeKey.Mountains, "Mountains", BiomeTier.Middling, LootKind.Albion, LootKind.Camelot),
        new(BiomeKey.Swamp, "Swamp", BiomeTier.Middling, LootKind.Celyddon, LootKind.Avalon),

        new(BiomeKey.Tundra, "Tundra", BiomeTier.Ultra, LootKind.Avalon, LootKind.Albion),
        new(BiomeKey.Wasteland, "Wasteland", BiomeTier.Ultra, LootKind.Camlann, LootKind.Celyddon),
    ];

    public static Biome? Find(string biomeKey) => All.FirstOrDefault(biome => biome.Key == biomeKey);

    /// <summary>The 3 site tiles each biome has (see draft_plan.md). The other 3 of its 6 tiles are resources.</summary>
    public static IReadOnlyList<string> SitesOf(string biomeKey) => Sites.GetValueOrDefault(biomeKey, []);

    private static readonly Dictionary<string, string[]> Sites = new()
    {
        [BiomeKey.Road] = [TileContent.Village, TileContent.Citizens, TileContent.Town],
        [BiomeKey.Plains] = [TileContent.Town, TileContent.Village, TileContent.Citizens],
        [BiomeKey.Hills] = [TileContent.Castle, TileContent.Hollows, TileContent.Citizens],
        [BiomeKey.Forest] = [TileContent.Citizens, TileContent.Town, TileContent.Hollows],
        [BiomeKey.Coast] = [TileContent.Village, TileContent.Citizens, TileContent.Castle],
        [BiomeKey.Desert] = [TileContent.Town, TileContent.Hollows, TileContent.Citizens],
        [BiomeKey.Mountains] = [TileContent.Castle, TileContent.Beasts, TileContent.Town],
        [BiomeKey.Swamp] = [TileContent.WitchTower, TileContent.Hollows, TileContent.Village],
        [BiomeKey.Tundra] = [TileContent.Beasts, TileContent.Village, TileContent.Town],
        [BiomeKey.Wasteland] = [TileContent.Castle, TileContent.Beasts, TileContent.WitchTower],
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
/// What it costs to move onto a tile, on top of 1 per space skipped over (so a cost of 0 is just the spaces skipped). Every biome has its
/// own four numbers (see draft_plan.md), within its tier's range: easy 0-3, middling 1-4, ultra 2-5. A tile uses one of them by what it holds.
/// </summary>
public static class MoveCosts
{
    /// <summary>Costs for one biome: a secondary resource, a primary resource, a friendly site (Town, Village, Castle) and a fight or Witch Tower.</summary>
    private record BiomeCosts(int Secondary, int Primary, int Site, int Fight);

    private static readonly Dictionary<string, BiomeCosts> ByBiome = new()
    {
        [BiomeKey.Road] = new(Secondary: 0, Primary: 0, Site: 1, Fight: 2),
        [BiomeKey.Plains] = new(Secondary: 0, Primary: 1, Site: 1, Fight: 2),
        [BiomeKey.Coast] = new(Secondary: 0, Primary: 1, Site: 2, Fight: 2),
        [BiomeKey.Hills] = new(Secondary: 1, Primary: 1, Site: 2, Fight: 3),
        [BiomeKey.Forest] = new(Secondary: 1, Primary: 2, Site: 2, Fight: 3),
        [BiomeKey.Desert] = new(Secondary: 1, Primary: 2, Site: 2, Fight: 4),
        [BiomeKey.Swamp] = new(Secondary: 1, Primary: 2, Site: 3, Fight: 3),
        [BiomeKey.Mountains] = new(Secondary: 2, Primary: 3, Site: 3, Fight: 4),
        [BiomeKey.Wasteland] = new(Secondary: 2, Primary: 2, Site: 3, Fight: 5),
        [BiomeKey.Tundra] = new(Secondary: 2, Primary: 3, Site: 4, Fight: 5),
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

    /// <summary>How many kinds of Loot there are.</summary>
    public static readonly int KindCount = Enum.GetValues<LootKind>().Length;

    public static int IndexOf(string name) => (int)Enum.Parse<LootKind>(name, ignoreCase: true);

    public static string NameOf(int index) => NameOf((LootKind)index);

    public static string NameOf(LootKind kind) => kind.ToString().ToLowerInvariant();

    /// <summary>The Loot a resource tile gives: its biome's primary or secondary Loot. Null for any other tile.</summary>
    public static string? FromTile(Biome biome, string content) => content switch
    {
        TileContent.Primary => NameOf(biome.Primary),
        TileContent.Secondary => NameOf(biome.Secondary),
        _ => null,
    };

    /// <summary>Adds Loot up to the limit. Returns the new holdings and the Loot that fitted (the rest is lost).</summary>
    public static (int[] Loot, List<string> Kept) Add(int[] loot, IEnumerable<string> gains)
    {
        var next = new int[KindCount];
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
    public static int ValueOf(ActionCard card) => card.Effects.FirstOrDefault(effect => effect.Type == ActionType.Move)?.Value ?? 1;
}

/// <summary>One tile of the board. Stored as "biome:content", e.g. "plains:town".</summary>
public record BoardTile(string Biome, string Content)
{
    /// <summary>A stored tile has two parts: the biome and the content.</summary>
    private const int PartCount = 2;

    public override string ToString() => $"{Biome}:{Content}";

    /// <summary>Reads a stored tile. Older games stored just the biome, which is treated as a primary resource tile.</summary>
    public static BoardTile Parse(string stored)
    {
        var parts = stored.Split(':', PartCount);

        return new BoardTile(parts[0], parts.Length > 1 ? parts[1] : TileContent.Primary);
    }
}

public static class PathGenerator
{
    public const int EasyCount = 3;
    public const int HardCount = 2;

    /// <summary>The board is made from the first two biomes of the Quest.</summary>
    public const int BiomesOnBoard = 2;

    /// <summary>One tile is always removed from the board, before any are removed for empty seats.</summary>
    public const int TilesAlwaysCut = 1;

    /// <summary>
    /// Rolls the biomes of a Quest: 3 different easy ones, then 2 different hard ones (Middling or Ultra),
    /// in that order. The map shows them as overlapping pairs, so 5 biomes make 4 tiles.
    /// </summary>
    public static List<string> Roll(Random random)
    {
        var easy = Biomes.All.Where(biome => biome.Tier == BiomeTier.Easy).Select(biome => biome.Key).ToArray();
        var hard = Biomes.All.Where(biome => biome.Tier != BiomeTier.Easy).Select(biome => biome.Key).ToArray();
        random.Shuffle(easy);
        random.Shuffle(hard);

        return [.. easy.Take(EasyCount), .. hard.Take(HardCount)];
    }

    public const int TilesCutPerEmptySeat = 2;

    /// <summary>A random resource token for every board tile: a Loot name such as "camlann".</summary>
    public static List<string> RollTokens(int count, Random random)
    {
        var tokens = new List<string>();

        for (var tile = 0; tile < count; tile++)
            tokens.Add(LootRules.NameOf(random.Next(LootRules.KindCount)));

        return tokens;
    }

    public const int MinBoardTiles = 4;

    /// <summary>
    /// The game board. Each of the Quest's first two biomes has 6 tiles: 2 primary resource, 1 secondary resource
    /// and its 3 sites. All 12 are shuffled together (so a biome can come several times in a row or be spread out).
    /// One random tile is removed, then 2 more for every empty seat (a seat nobody is playing), but never going
    /// below 4 tiles. With every seat full that leaves 11 tiles.
    /// </summary>
    public static List<BoardTile> RollBoard(IReadOnlyList<string> route, int emptySeats, Random random)
    {
        if (route.Count < BiomesOnBoard) return [];
        var tiles = new List<BoardTile>();

        foreach (var biome in route.Take(BiomesOnBoard))
            tiles.AddRange(TilesOf(biome));

        random.Shuffle(CollectionsMarshal.AsSpan(tiles));

        var tilesCut = TilesAlwaysCut + TilesCutPerEmptySeat * Math.Max(0, emptySeats);
        var keep = Math.Max(MinBoardTiles, tiles.Count - tilesCut);

        while (tiles.Count > keep) tiles.RemoveAt(random.Next(tiles.Count));

        return tiles;
    }

    /// <summary>The 6 tiles of one biome: 2 primary resources, 1 secondary resource and its 3 sites.</summary>
    private static IEnumerable<BoardTile> TilesOf(string biome)
    {
        var contents = new List<string> { TileContent.Primary, TileContent.Primary, TileContent.Secondary };
        contents.AddRange(Biomes.SitesOf(biome));

        return contents.Select(content => new BoardTile(biome, content));
    }
}

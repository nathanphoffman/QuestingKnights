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

    public const int TilesPerBiome = 5;
    public const int TilesCutPerEmptySeat = 2;
    public const int MinBoardTiles = 4;

    /// <summary>
    /// The game board: 5 tiles of the Quest's first biome and 5 of its second, in a random order
    /// (so the same biome can come several times in a row or be spread out). One random tile is removed,
    /// then 2 more for every empty seat (a seat nobody is playing), but never going below 4 tiles.
    /// With every seat full that leaves 9 tiles.
    /// </summary>
    public static List<string> RollBoard(IReadOnlyList<string> route, int emptySeats, Random rng)
    {
        if (route.Count < 2) return [];
        var tiles = Enumerable.Repeat(route[0], TilesPerBiome).Concat(Enumerable.Repeat(route[1], TilesPerBiome)).ToList();
        rng.Shuffle(CollectionsMarshal.AsSpan(tiles));

        var cut = 1 + TilesCutPerEmptySeat * Math.Max(0, emptySeats);
        var keep = Math.Max(MinBoardTiles, tiles.Count - cut);
        while (tiles.Count > keep) tiles.RemoveAt(rng.Next(tiles.Count));
        return tiles;
    }
}

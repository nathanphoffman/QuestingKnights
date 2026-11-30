using QuestingKnights.Api.Models;
using QuestingKnights.Api.Services;

namespace QuestingKnights.Tests;

public class PathTests
{
    [Fact]
    public void A_roll_has_three_different_easy_biomes_then_two_different_hard_ones()
    {
        for (var seed = 0; seed < 50; seed++)
        {
            var route = PathGenerator.Roll(new Random(seed)).Select(key => Biomes.Find(key)!).ToList();

            Assert.Equal(5, route.Count);
            Assert.Equal(5, route.Select(biome => biome.Key).Distinct().Count());
            Assert.All(route.Take(3), biome => Assert.Equal(BiomeTier.Easy, biome.Tier));
            Assert.All(route.Skip(3), biome => Assert.NotEqual(BiomeTier.Easy, biome.Tier));
        }
    }

    [Fact]
    public void Tiles_are_overlapping_pairs_of_the_route()
    {
        var tiles = GameService.ToPath(["plains", "hills", "forest", "swamp", "wasteland"]);

        Assert.Equal(
            ["plains+hills", "hills+forest", "forest+swamp", "swamp+wasteland"],
            tiles.Select(tile => $"{tile.From.Key}+{tile.To.Key}"));
    }

    [Fact]
    public void An_unstarted_game_has_no_path()
    {
        Assert.Empty(GameService.ToPath([]));
    }

    [Fact]
    public void Each_loot_is_primary_once_and_secondary_once_in_both_groups()
    {
        foreach (var group in new[] { Biomes.All.Where(biome => biome.Tier == BiomeTier.Easy), Biomes.All.Where(biome => biome.Tier != BiomeTier.Easy) })
        {
            var biomes = group.ToList();
            Assert.Equal(5, biomes.Select(biome => biome.Primary).Distinct().Count());
            Assert.Equal(5, biomes.Select(biome => biome.Secondary).Distinct().Count());
            Assert.All(biomes, biome => Assert.NotEqual(biome.Primary, biome.Secondary));
        }
    }

    [Fact]
    public void The_board_has_eleven_tiles_from_six_of_each_of_the_first_two_biomes_minus_one()
    {
        for (var seed = 0; seed < 50; seed++)
        {
            var board = PathGenerator.RollBoard(["plains", "hills", "forest", "swamp", "wasteland"], 0, new Random(seed));
            var plains = board.Count(tile => tile.Biome == "plains");
            var hills = board.Count(tile => tile.Biome == "hills");

            Assert.Equal(11, board.Count);
            Assert.Equal(11, plains + hills);
            Assert.Contains((plains, hills), new[] { (5, 6), (6, 5) });
        }
    }

    [Fact]
    public void Either_biome_can_lose_the_removed_tile()
    {
        var lost = Enumerable.Range(0, 50)
            .Select(seed => PathGenerator.RollBoard(["plains", "hills"], 0, new Random(seed)).Count(tile => tile.Biome == "plains"))
            .Distinct();

        Assert.Equal([5, 6], lost.Order());
    }

    [Fact]
    public void The_board_order_is_random()
    {
        var orders = Enumerable.Range(0, 20)
            .Select(seed => string.Join(",", PathGenerator.RollBoard(["plains", "hills"], 0, new Random(seed)).Select(tile => tile.ToString())))
            .Distinct();

        Assert.True(orders.Count() > 1);
    }

    [Fact]
    public void An_unstarted_game_has_no_board()
    {
        Assert.Empty(PathGenerator.RollBoard([], 0, new Random(1)));
        Assert.Empty(GameService.ToBoard([]));
    }

    [Theory]
    [InlineData(5, 11)]
    [InlineData(4, 9)]
    [InlineData(3, 7)]
    [InlineData(2, 5)]
    [InlineData(1, 4)]
    public void Two_tiles_go_for_every_empty_seat_down_to_a_minimum_of_four(int players, int expectedTiles)
    {
        var board = PathGenerator.RollBoard(["plains", "hills"], GameService.MaxPlayers - players, new Random(7));

        Assert.Equal(expectedTiles, board.Count);
        Assert.All(board, tile => Assert.Contains(tile.Biome, new[] { "plains", "hills" }));
    }

    [Fact]
    public void Five_players_is_the_maximum()
    {
        Assert.Equal(5, GameService.MaxPlayers);
    }

    [Fact]
    public void Every_biome_has_three_site_tiles()
    {
        var full = Biomes.All.Select(biome => (biome.Key, Sites: Biomes.SitesOf(biome.Key))).ToList();

        Assert.All(full, entry => Assert.Equal(3, entry.Sites.Count));
        Assert.All(full, entry => Assert.All(entry.Sites, content => Assert.DoesNotContain(content, new[] { TileContent.Primary, TileContent.Secondary })));
    }

    [Fact]
    public void Only_harsh_biomes_have_beast_fights()
    {
        var withBeasts = Biomes.All.Where(biome => Biomes.SitesOf(biome.Key).Contains(TileContent.Beasts)).Select(biome => biome.Tier);

        Assert.All(withBeasts, tier => Assert.NotEqual(BiomeTier.Easy, tier));
    }

    [Fact]
    public void Tiles_are_stored_as_biome_and_content_and_read_back()
    {
        Assert.Equal("plains:town", new BoardTile("plains", TileContent.Town).ToString());
        Assert.Equal(new BoardTile("plains", TileContent.Town), BoardTile.Parse("plains:town"));
        Assert.Equal(new BoardTile("witch", TileContent.WitchTower), BoardTile.Parse("witch:witch-tower"));
    }

    [Fact]
    public void A_game_stored_before_tiles_had_content_reads_as_primary_resource_tiles()
    {
        var board = GameService.ToBoard(["plains", "hills"]);

        Assert.Equal([TileContent.Primary, TileContent.Primary], board.Select(tile => tile.Content));
        Assert.Equal(["plains", "hills"], board.Select(tile => tile.Biome.Key));
    }

    [Fact]
    public void A_full_board_has_six_resource_tiles_and_six_sites_minus_the_one_removed()
    {
        var boards = Enumerable.Range(0, 30).Select(seed => PathGenerator.RollBoard(["plains", "hills"], 0, new Random(seed))).ToList();

        // Two biomes make 6 resource tiles (2 primary + 1 secondary each) and 6 site tiles; exactly one tile is removed.
        Assert.All(boards, generated => Assert.Equal(11, generated.Count));
        Assert.All(boards, generated => Assert.InRange(generated.Count(tile => tile.Content is TileContent.Primary or TileContent.Secondary), 5, 6));
        Assert.All(boards, generated => Assert.InRange(generated.Count(tile => tile.Content is not (TileContent.Primary or TileContent.Secondary)), 5, 6));
    }

    [Fact]
    public void Every_cost_stays_inside_its_tiers_range()
    {
        var contents = new[] { TileContent.Secondary, TileContent.Primary, TileContent.Town, TileContent.WitchTower, TileContent.Citizens };
        var ranges = new Dictionary<BiomeTier, (int Min, int Max)>
        {
            [BiomeTier.Easy] = (0, 3), [BiomeTier.Middling] = (1, 4), [BiomeTier.Ultra] = (2, 5),
        };

        foreach (var biome in Biomes.All)
            Assert.All(contents, content => Assert.InRange(MoveCosts.For(biome, content), ranges[biome.Tier].Min, ranges[biome.Tier].Max));
    }

    [Fact]
    public void A_secondary_resource_is_never_dearer_than_anything_else_in_its_biome()
    {
        var contents = new[] { TileContent.Primary, TileContent.Town, TileContent.Village, TileContent.Castle, TileContent.WitchTower, TileContent.Citizens, TileContent.Hollows, TileContent.Beasts };

        foreach (var biome in Biomes.All)
            Assert.All(contents, content => Assert.True(MoveCosts.For(biome, TileContent.Secondary) <= MoveCosts.For(biome, content)));
    }

    [Theory]
    [InlineData("road", TileContent.Secondary, 0)]
    [InlineData("road", TileContent.Citizens, 2)]
    [InlineData("plains", TileContent.Primary, 1)]
    [InlineData("forest", TileContent.Town, 2)]
    [InlineData("hills", TileContent.Hollows, 3)]
    [InlineData("swamp", TileContent.WitchTower, 3)]
    [InlineData("mountains", TileContent.Beasts, 4)]
    [InlineData("tundra", TileContent.Village, 4)]
    [InlineData("wasteland", TileContent.Beasts, 5)]
    public void Each_biome_has_its_own_costs_by_what_the_tile_holds(string biome, string content, int cost)
    {
        Assert.Equal(cost, MoveCosts.For(Biomes.Find(biome)!, content));
    }

    [Fact]
    public void Resources_are_cheaper_than_any_site_in_the_same_biome()
    {
        foreach (var biome in Biomes.All)
        {
            var cheapestSite = Biomes.SitesOf(biome.Key).Min(content => MoveCosts.For(biome, content));
            Assert.True(MoveCosts.For(biome, TileContent.Primary) <= cheapestSite);
        }
    }

    [Fact]
    public void The_board_state_carries_each_tiles_cost()
    {
        var board = GameService.ToBoard(["tundra:secondary", "tundra:beasts", "road:primary"]);

        Assert.Equal([2, 5, 0], board.Select(tile => tile.Cost));
    }
}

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
            var route = PathGenerator.Roll(new Random(seed)).Select(k => Biomes.Find(k)!).ToList();

            Assert.Equal(5, route.Count);
            Assert.Equal(5, route.Select(b => b.Key).Distinct().Count());
            Assert.All(route.Take(3), b => Assert.Equal(BiomeTier.Easy, b.Tier));
            Assert.All(route.Skip(3), b => Assert.NotEqual(BiomeTier.Easy, b.Tier));
        }
    }

    [Fact]
    public void Tiles_are_overlapping_pairs_of_the_route()
    {
        var tiles = GameService.ToPath(["plains", "hills", "forest", "swamp", "wasteland"]);

        Assert.Equal(
            ["plains+hills", "hills+forest", "forest+swamp", "swamp+wasteland"],
            tiles.Select(t => $"{t.From.Key}+{t.To.Key}"));
    }

    [Fact]
    public void An_unstarted_game_has_no_path()
    {
        Assert.Empty(GameService.ToPath([]));
    }

    [Fact]
    public void Each_loot_is_primary_once_and_secondary_once_in_both_groups()
    {
        foreach (var group in new[] { Biomes.All.Where(b => b.Tier == BiomeTier.Easy), Biomes.All.Where(b => b.Tier != BiomeTier.Easy) })
        {
            var biomes = group.ToList();
            Assert.Equal(5, biomes.Select(b => b.Primary).Distinct().Count());
            Assert.Equal(5, biomes.Select(b => b.Secondary).Distinct().Count());
            Assert.All(biomes, b => Assert.NotEqual(b.Primary, b.Secondary));
        }
    }

    [Fact]
    public void The_board_has_nine_tiles_from_five_of_each_of_the_first_two_biomes_minus_one()
    {
        for (var seed = 0; seed < 50; seed++)
        {
            var board = PathGenerator.RollBoard(["plains", "hills", "forest", "swamp", "wasteland"], 0, new Random(seed));
            var plains = board.Count(k => k == "plains");
            var hills = board.Count(k => k == "hills");

            Assert.Equal(9, board.Count);
            Assert.Equal(9, plains + hills);
            Assert.Contains((plains, hills), new[] { (4, 5), (5, 4) });
        }
    }

    [Fact]
    public void Either_biome_can_lose_the_removed_tile()
    {
        var lost = Enumerable.Range(0, 50)
            .Select(seed => PathGenerator.RollBoard(["plains", "hills"], 0, new Random(seed)).Count(k => k == "plains"))
            .Distinct();

        Assert.Equal([4, 5], lost.Order());
    }

    [Fact]
    public void The_board_order_is_random()
    {
        var orders = Enumerable.Range(0, 20)
            .Select(seed => string.Join(",", PathGenerator.RollBoard(["plains", "hills"], 0, new Random(seed))))
            .Distinct();

        Assert.True(orders.Count() > 1);
    }

    [Fact]
    public void An_unstarted_game_has_no_board()
    {
        Assert.Empty(PathGenerator.RollBoard([], 0, new Random(1)));
        Assert.Empty(GameService.ToBiomes([]));
    }

    [Theory]
    [InlineData(5, 9)]
    [InlineData(4, 7)]
    [InlineData(3, 5)]
    [InlineData(2, 4)]
    [InlineData(1, 4)]
    public void Two_tiles_go_for_every_empty_seat_down_to_a_minimum_of_four(int players, int expectedTiles)
    {
        var board = PathGenerator.RollBoard(["plains", "hills"], GameService.MaxPlayers - players, new Random(7));

        Assert.Equal(expectedTiles, board.Count);
        Assert.All(board, k => Assert.Contains(k, new[] { "plains", "hills" }));
    }

    [Fact]
    public void Five_players_is_the_maximum()
    {
        Assert.Equal(5, GameService.MaxPlayers);
    }
}

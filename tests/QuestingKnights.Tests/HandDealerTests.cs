using QuestingKnights.Api.Services;

namespace QuestingKnights.Tests;

public class HandDealerTests
{
    private static readonly int[] Pool = [1, 2, 3, 4, 5, 6, 7];

    [Fact]
    public void Deals_the_requested_number_of_different_cards()
    {
        var hand = HandDealer.Deal(Pool, 5, new Random(1));
        Assert.Equal(5, hand.Count);
        Assert.Equal(5, hand.Distinct().Count());
        Assert.All(hand, card => Assert.Contains(card, Pool));
    }

    [Fact]
    public void Deals_the_whole_pool_when_it_is_smaller_than_the_hand()
    {
        Assert.Equal(3, HandDealer.Deal(new[] { 1, 2, 3 }, 5, new Random(1)).Count);
    }

    [Fact]
    public void Different_seeds_give_different_hands()
    {
        var hands = Enumerable.Range(0, 20).Select(seed => string.Join(",", HandDealer.Deal(Pool, 5, new Random(seed)))).Distinct();
        Assert.True(hands.Count() > 1);
    }

    [Fact]
    public void The_starting_hand_is_five_cards() => Assert.Equal(5, HandDealer.StartingHandSize);
}

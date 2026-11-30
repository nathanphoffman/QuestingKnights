using Microsoft.EntityFrameworkCore;
using QuestingKnights.Api.Data;
using QuestingKnights.Api.Models;

namespace QuestingKnights.Api.Services;

public interface ICardService
{
    Task<IReadOnlyList<ActionCard>> GetHandAsync(CancellationToken ct = default);
}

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

public class CardService(AppDbContext db) : ICardService
{
    // No game logic yet: deal a random starting hand from the action cards (never Wounds).
    // Monster cards (like the Red Dragon) stay in the database but are never part of a hand.
    public async Task<IReadOnlyList<ActionCard>> GetHandAsync(CancellationToken ct = default)
    {
        var pool = await db.ActionCards.AsNoTracking()
            .Where(c => c.Variant != CardVariant.Wound)
            .ToListAsync(ct);
        return HandDealer.Deal(pool, HandDealer.StartingHandSize, Random.Shared);
    }
}

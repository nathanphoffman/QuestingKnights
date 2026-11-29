using Microsoft.EntityFrameworkCore;
using QuestingKnights.Api.Data;
using QuestingKnights.Api.Models;

namespace QuestingKnights.Api.Services;

public interface ICardService
{
    Task<IReadOnlyList<ActionCard>> GetHandAsync(CancellationToken ct = default);
}

public class CardService(AppDbContext db) : ICardService
{
    // No game logic yet: everyone gets every action card (except Wounds) as their hand.
    // Monster cards (like the Red Dragon) stay in the database but are never part of a hand.
    public async Task<IReadOnlyList<ActionCard>> GetHandAsync(CancellationToken ct = default) =>
        await db.ActionCards.AsNoTracking()
            .Where(c => c.Variant != CardVariant.Wound)
            .OrderBy(c => c.Id)
            .ToListAsync(ct);
}

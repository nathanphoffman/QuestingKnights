using Microsoft.EntityFrameworkCore;
using QuestingKnights.Api.Data;
using QuestingKnights.Api.Models;

namespace QuestingKnights.Api.Services;

public interface ICardService
{
    Task<IReadOnlyList<MonsterCard>> GetHandAsync(int size, CancellationToken ct = default);
}

public class CardService(AppDbContext db) : ICardService
{
    // No game logic yet: the "hand" is just the Red Dragon repeated.
    public async Task<IReadOnlyList<MonsterCard>> GetHandAsync(int size, CancellationToken ct = default)
    {
        var card = await db.MonsterCards.AsNoTracking().FirstOrDefaultAsync(c => c.Slug == "red-dragon", ct);
        return card is null ? [] : Enumerable.Repeat(card, size).ToList();
    }
}

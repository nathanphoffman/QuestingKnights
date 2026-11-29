using Microsoft.EntityFrameworkCore;
using QuestingKnights.Api.Models;

namespace QuestingKnights.Api.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext db)
    {
        if (await db.MonsterCards.AnyAsync(c => c.Slug == "red-dragon")) return;

        db.MonsterCards.Add(new MonsterCard
        {
            Slug = "red-dragon",
            Name = "The Red Dragon",
            ArtKey = "red-dragon",
            Site = "Dinas Emrys",
            Flavour = "Beneath the tower that would not stand, the red dragon still wrestles the white.",
            Armour = 9,
            ArmourMods = [new() { Type = ElementType.Fire, Value = 2 }],
            Attack = 5,
            AttackMods =
            [
                new() { Type = ElementType.Fire, Value = 2 },
                new() { Type = ElementType.Ice, Value = -2 },
                new() { Type = ElementType.Physical, Value = 1 },
            ],
            Renown = 5,
            Loot = 2,
            Relics = 1,
            FleeRenownLoss = 2,
            Keywords =
            [
                new() { Name = "Brutal", Rules = "you take 2 wounds if you lose to this monster." },
                new() { Name = "Swift", Rules = "it attacks twice." },
            ],
        });
        await db.SaveChangesAsync();
    }
}

using Microsoft.EntityFrameworkCore;
using QuestingKnights.Api.Models;

namespace QuestingKnights.Api.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext db)
    {
        await SeedMonstersAsync(db);
        await SeedActionCardsAsync(db);
    }

    private static async Task SeedActionCardsAsync(AppDbContext db)
    {
        if (await db.ActionCards.AnyAsync()) return;

        static List<CardEffect> One(ActionType t, int v) => [new() { Type = t, Value = v }];

        // Order here is the order the hand is dealt in.
        db.ActionCards.AddRange(
            new ActionCard { Slug = "forest-road", Name = "Forest Road", Packet = Packet.Tristan, Effects = One(ActionType.Move, 2),
                BasicText = "Move 2.", PoweredText = "Move 4. You may pass a Danger without stopping.", CanPlaySideways = true },
            new ActionCard { Slug = "swift-blade", Name = "Swift Blade", Packet = Packet.Tristan, Effects = One(ActionType.Attack, 2),
                BasicText = "Attack 2.", PoweredText = "Attack 4.", CanPlaySideways = true },
            new ActionCard { Slug = "shield-of-cornwall", Name = "Shield of Cornwall", Packet = Packet.Tristan, Effects = One(ActionType.Block, 3),
                BasicText = "Block 3.", PoweredText = "Block 5. Take no wound from the first unblocked point.", CanPlaySideways = true },
            new ActionCard { Slug = "royal-bidding", Name = "Royal Bidding", Packet = Packet.Isolde, Effects = One(ActionType.Command, 2),
                BasicText = "Command 2.", PoweredText = "Command 4. An ally may draw 1 card.", CanPlaySideways = true },
            new ActionCard { Slug = "healing-draught", Name = "Healing Draught", Packet = Packet.Isolde, Effects = One(ActionType.Recover, 2),
                BasicText = "Recover 2: discard up to 2 {blood} wounds as {scar} scars.",
                PoweredText = "Recover 2, but return 1 healed wound to the box instead of scarring.", CanPlaySideways = false },
            new ActionCard { Slug = "hunters-stride", Name = "Hunter's Stride", Packet = Packet.Tristan,
                Effects = [new() { Type = ActionType.Move, Value = 2 }, new() { Type = ActionType.Attack, Value = 1 }],
                BasicText = "Move 2 *or* Attack 1.", PoweredText = "Move 2 *and* Attack 2.", CanPlaySideways = true },
            new ActionCard { Slug = "bane-of-morholt", Name = "Bane of Morholt", Packet = Packet.Tristan, Variant = CardVariant.Ultimate,
                Effects = One(ActionType.Attack, 5), BasicText = "Attack 5.", PoweredText = "Attack 8. Ignore the enemy's Armour bonuses.", CanPlaySideways = true },
            new ActionCard { Slug = "wound", Name = "Wound", Variant = CardVariant.Wound, CanPlaySideways = false });
        await db.SaveChangesAsync();
    }

    private static async Task SeedMonstersAsync(AppDbContext db)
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

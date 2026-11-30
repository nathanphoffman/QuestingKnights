using Microsoft.EntityFrameworkCore;
using QuestingKnights.Api.Models;

namespace QuestingKnights.Api.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext database)
    {
        await SeedMonstersAsync(database);
        await SeedActionCardsAsync(database);
    }

    private static async Task SeedActionCardsAsync(AppDbContext database)
    {
        static List<CardEffect> One(ActionType type, int value) => [new() { Type = type, Value = value }];

        static List<CardEffect> Two(ActionType firstType, int firstValue, ActionType secondType, int secondValue) =>
            [new() { Type = firstType, Value = firstValue }, new() { Type = secondType, Value = secondValue }];

        // Order here is the order the hand is dealt in. Each card is listed once; a packet's extra copies come with real packet decks.
        var cards = new List<ActionCard>
        {
            // Tristan: the Cornish huntsman and harper. Mostly Attack, Move and Block.
            new() { Slug = "forest-road", Name = "Forest Road", Packet = Packet.Tristan, Effects = One(ActionType.Move, 2),
                BasicText = "Move 2.", PoweredText = "Move 4. You may pass a Danger without stopping.", CanPlaySideways = true },
            new() { Slug = "swift-blade", Name = "Swift Blade", Packet = Packet.Tristan, Effects = One(ActionType.Attack, 2),
                BasicText = "Attack 2.", PoweredText = "Attack 4.", CanPlaySideways = true },
            new() { Slug = "shield-of-cornwall", Name = "Shield of Cornwall", Packet = Packet.Tristan, Effects = One(ActionType.Block, 3),
                BasicText = "Block 3.", PoweredText = "Block 5. Take no wound from the first unblocked point.", CanPlaySideways = true },
            new() { Slug = "royal-bidding", Name = "Royal Bidding", Packet = Packet.Isolde, Effects = One(ActionType.Command, 2),
                BasicText = "Command 2.", PoweredText = "Command 4. An ally may draw 1 card.", CanPlaySideways = true },
            new() { Slug = "healing-draught", Name = "Healing Draught", Packet = Packet.Isolde, Effects = One(ActionType.Recover, 2),
                BasicText = "Recover 2: discard up to 2 {blood} wounds as {scar} scars.",
                PoweredText = "Recover 2, but return 1 healed wound to the box instead of scarring.", CanPlaySideways = false },
            new() { Slug = "hunters-stride", Name = "Hunter's Stride", Packet = Packet.Tristan, Effects = Two(ActionType.Move, 2, ActionType.Attack, 1),
                BasicText = "Move 2 *or* Attack 1.", PoweredText = "Move 2 *and* Attack 2.", CanPlaySideways = true },
            new() { Slug = "bane-of-morholt", Name = "Bane of Morholt", Packet = Packet.Tristan, Variant = CardVariant.Ultimate,
                Effects = One(ActionType.Attack, 5), BasicText = "Attack 5.", PoweredText = "Attack 8. Ignore the enemy's Armour bonuses.", CanPlaySideways = true },
            new() { Slug = "wanderer-of-lyonesse", Name = "Wanderer of Lyonesse", Packet = Packet.Tristan, Effects = One(ActionType.Move, 3),
                BasicText = "Move 3.", PoweredText = "Move 5.", CanPlaySideways = true },
            new() { Slug = "lone-archer", Name = "Lone Archer", Packet = Packet.Tristan, Effects = One(ActionType.Attack, 3),
                BasicText = "Attack 3.", PoweredText = "Attack 5.", CanPlaySideways = true },
            new() { Slug = "cornish-mail", Name = "Cornish Mail", Packet = Packet.Tristan, Effects = One(ActionType.Block, 4),
                BasicText = "Block 4.", PoweredText = "Block 6.", CanPlaySideways = true },
            new() { Slug = "parry-and-riposte", Name = "Parry and Riposte", Packet = Packet.Tristan, Effects = Two(ActionType.Block, 2, ActionType.Attack, 2),
                BasicText = "Block 2 *or* Attack 2.", PoweredText = "Block 2 *and* Attack 2.", CanPlaySideways = true },
            new() { Slug = "princes-command", Name = "Prince's Command", Packet = Packet.Tristan, Effects = One(ActionType.Command, 2),
                BasicText = "Command 2.", PoweredText = "Command 3. An ally may draw 1 card.", CanPlaySideways = true },
            new() { Slug = "bind-the-wound", Name = "Bind the Wound", Packet = Packet.Tristan, Effects = One(ActionType.Recover, 2),
                BasicText = "Recover 2.", PoweredText = "Recover 3.", CanPlaySideways = false },

            // Isolde: the Irish queen and healer. Mostly Command and Recover, with some Move and Block.
            new() { Slug = "harp-of-erin", Name = "Harp of Erin", Packet = Packet.Isolde, Effects = One(ActionType.Command, 3),
                BasicText = "Command 3.", PoweredText = "Command 5.", CanPlaySideways = true },
            new() { Slug = "queens-counsel", Name = "Queen's Counsel", Packet = Packet.Isolde, Effects = One(ActionType.Command, 3),
                BasicText = "Command 3.", PoweredText = "Command 4. You draw 1 card.", CanPlaySideways = true },
            new() { Slug = "herbwifes-salve", Name = "Herbwife's Salve", Packet = Packet.Isolde, Effects = One(ActionType.Recover, 3),
                BasicText = "Recover 3.", PoweredText = "Recover 3, and return 1 healed wound to the box.", CanPlaySideways = false },
            new() { Slug = "sea-crossing", Name = "Sea Crossing", Packet = Packet.Isolde, Effects = One(ActionType.Move, 3),
                BasicText = "Move 3.", PoweredText = "Move 5.", CanPlaySideways = true },
            new() { Slug = "moonlit-escape", Name = "Moonlit Escape", Packet = Packet.Isolde, Effects = Two(ActionType.Move, 2, ActionType.Block, 2),
                BasicText = "Move 2 *or* Block 2.", PoweredText = "Move 2 *and* Block 2.", CanPlaySideways = true },
            new() { Slug = "veil-of-mist", Name = "Veil of Mist", Packet = Packet.Isolde, Effects = One(ActionType.Block, 3),
                BasicText = "Block 3.", PoweredText = "Block 5.", CanPlaySideways = true },
            new() { Slug = "hidden-dagger", Name = "Hidden Dagger", Packet = Packet.Isolde, Effects = One(ActionType.Attack, 2),
                BasicText = "Attack 2.", PoweredText = "Attack 4.", CanPlaySideways = true },
            new() { Slug = "venomed-cup", Name = "Venomed Cup", Packet = Packet.Isolde, Effects = One(ActionType.Attack, 2),
                BasicText = "Attack 2.", PoweredText = "Attack 5. The enemy's Attack is -1.", CanPlaySideways = true },
            new() { Slug = "potion-of-love", Name = "The Potion of Love", Packet = Packet.Isolde, Variant = CardVariant.Ultimate,
                Effects = One(ActionType.Recover, 4), BasicText = "Recover 4.", PoweredText = "Recover 6. Your ally draws 2 cards.", CanPlaySideways = false },

            new() { Slug = ActionCard.WoundSlug, Name = "Wound", Variant = CardVariant.Wound, CanPlaySideways = false },
        };

        // Add only the cards the database doesn't have yet, so an existing database picks up new cards.
        var have = (await database.ActionCards.Select(card => card.Slug).ToListAsync()).ToHashSet();
        var missing = cards.Where(card => !have.Contains(card.Slug)).ToList();

        if (missing.Count == 0) return;
        database.ActionCards.AddRange(missing);
        await database.SaveChangesAsync();
    }

    private static async Task SeedMonstersAsync(AppDbContext database)
    {
        if (await database.MonsterCards.AnyAsync(card => card.Slug == "red-dragon")) return;

        database.MonsterCards.Add(new MonsterCard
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

        await database.SaveChangesAsync();
    }
}

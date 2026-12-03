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
        static List<CardEffect> One(ActionType type, int value, ElementType element = ElementType.Physical) =>
            [new() { Type = type, Value = value, Element = element }];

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
            new() { Slug = "lone-archer", Name = "Lone Archer", Packet = Packet.Tristan, Effects = One(ActionType.Attack, 3, ElementType.Fire),
                BasicText = "Fire Attack 3.", PoweredText = "Fire Attack 5.", CanPlaySideways = true },
            new() { Slug = "cornish-mail", Name = "Cornish Mail", Packet = Packet.Tristan, Effects = One(ActionType.Block, 4, ElementType.Fire),
                BasicText = "Fire Block 4.", PoweredText = "Fire Block 6.", CanPlaySideways = true },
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
            new() { Slug = "veil-of-mist", Name = "Veil of Mist", Packet = Packet.Isolde, Effects = One(ActionType.Block, 3, ElementType.Ice),
                BasicText = "Ice Block 3.", PoweredText = "Ice Block 5.", CanPlaySideways = true },
            new() { Slug = "hidden-dagger", Name = "Hidden Dagger", Packet = Packet.Isolde, Effects = One(ActionType.Attack, 2, ElementType.Ice),
                BasicText = "Ice Attack 2.", PoweredText = "Ice Attack 4.", CanPlaySideways = true },
            new() { Slug = "venomed-cup", Name = "Venomed Cup", Packet = Packet.Isolde, Effects = One(ActionType.Attack, 2),
                BasicText = "Attack 2.", PoweredText = "Attack 5. The enemy's Attack is -1.", CanPlaySideways = true },
            new() { Slug = "potion-of-love", Name = "The Potion of Love", Packet = Packet.Isolde, Variant = CardVariant.Ultimate,
                Effects = One(ActionType.Recover, 4), BasicText = "Recover 4.", PoweredText = "Recover 6. Your ally draws 2 cards.", CanPlaySideways = false },

            // Artifacts: won at the Witch Tower, never in a starting deck.
            new() { Slug = "excalibur", Name = "Excalibur", Variant = CardVariant.Artifact, Effects = One(ActionType.Attack, 7),
                BasicText = "Attack 7.", PoweredText = "Attack 10.", CanPlaySideways = true },
            new() { Slug = "carnwennan", Name = "Carnwennan", Variant = CardVariant.Artifact, Effects = One(ActionType.Attack, 6, ElementType.Ice),
                BasicText = "Ice Attack 6.", PoweredText = "Ice Attack 9.", CanPlaySideways = true },
            new() { Slug = "pridwen", Name = "Pridwen", Variant = CardVariant.Artifact, Effects = One(ActionType.Block, 7),
                BasicText = "Block 7.", PoweredText = "Block 10.", CanPlaySideways = true },
            new() { Slug = "llamrei", Name = "Llamrei", Variant = CardVariant.Artifact, Effects = One(ActionType.Move, 6),
                BasicText = "Move 6.", PoweredText = "Move 9.", CanPlaySideways = true },
            new() { Slug = "horn-of-bran", Name = "Horn of Bran", Variant = CardVariant.Artifact, Effects = One(ActionType.Command, 6),
                BasicText = "Command 6.", PoweredText = "Command 9.", CanPlaySideways = true },
            new() { Slug = "cauldron-of-rebirth", Name = "Cauldron of Rebirth", Variant = CardVariant.Artifact, Effects = One(ActionType.Recover, 5),
                BasicText = "Recover 5.", PoweredText = "Recover 8.", CanPlaySideways = true },

            new() { Slug = ActionCard.WoundSlug, Name = "Wound", Variant = CardVariant.Wound, CanPlaySideways = false },
        };

        // Cards already there get the current effects and text.
        foreach (var existing in await database.ActionCards.ToListAsync())
        {
            if (cards.FirstOrDefault(card => card.Slug == existing.Slug) is not { } current) continue;
            existing.Effects = current.Effects.Select(effect => new CardEffect { Type = effect.Type, Value = effect.Value, Element = effect.Element }).ToList();
            existing.BasicText = current.BasicText;
            existing.PoweredText = current.PoweredText;
        }

        await database.SaveChangesAsync();

        // Add only the cards the database doesn't have yet, so an existing database picks up new cards.
        var have = (await database.ActionCards.Select(card => card.Slug).ToListAsync()).ToHashSet();
        var missing = cards.Where(card => !have.Contains(card.Slug)).ToList();

        if (missing.Count == 0) return;
        database.ActionCards.AddRange(missing);
        await database.SaveChangesAsync();
    }

    private static async Task SeedMonstersAsync(AppDbContext database)
    {
        var have = await database.MonsterCards.ToDictionaryAsync(card => card.Slug);

        foreach (var current in Monsters())
        {
            if (!have.TryGetValue(current.Slug, out var existing))
            {
                database.MonsterCards.Add(current);

                continue;
            }

            // A card already there gets the current numbers and text.
            current.Id = existing.Id;
            database.Entry(existing).CurrentValues.SetValues(current);
            existing.ArmourMods = current.ArmourMods;
            existing.AttackMods = current.AttackMods;
            existing.Keywords = current.Keywords;
        }

        await database.SaveChangesAsync();
    }

    // Modifiers on what you use: 2 is ×2, -2 is ÷2.
    private static StatModifier Double(ElementType type) => new() { Type = type, Value = 2 };
    private static StatModifier Half(ElementType type) => new() { Type = type, Value = -2 };

    private static CardKeyword Brutal() => new() { Name = "Brutal", Rules = "you take 2 wounds if you lose to this monster." };
    private static CardKeyword Swift() => new() { Name = "Swift", Rules = "it attacks twice." };

    private static MonsterCard Monster(
        MonsterDeck deck, string slug, string name, string site, int armour, int attack, int renown, int loot, int flee,
        string flavour, List<StatModifier>? armourMods = null, List<StatModifier>? attackMods = null, List<CardKeyword>? keywords = null) =>
        new()
        {
            Deck = deck, Slug = slug, ArtKey = slug, Name = name, Site = site, Armour = armour, Attack = attack,
            Renown = renown, Loot = loot, FleeRenownLoss = flee, Flavour = flavour,
            ArmourMods = armourMods ?? [], AttackMods = attackMods ?? [], Keywords = keywords ?? [],
        };

    private static List<MonsterCard> Monsters()
    {
        var dragon = Monster(MonsterDeck.Beasts, "red-dragon", "The Red Dragon", "Dinas Emrys", 9, 5, 5, 2, 2,
            "Beneath the tower that would not stand, the red dragon still wrestles the white.",
            [Half(ElementType.Fire), Double(ElementType.Ice)], [Half(ElementType.Fire), Double(ElementType.Ice)], [Brutal(), Swift()]);
        dragon.Relics = 1;

        return
        [
            Monster(MonsterDeck.Citizens, "highway-bandit", "Highway Bandit", "The Old Road", 3, 2, 1, 1, 1,
                "Your purse or your blood, and he is not particular which."),
            Monster(MonsterDeck.Citizens, "poacher", "Desperate Poacher", "The King's Wood", 3, 3, 1, 1, 1,
                "A hungry man shoots first.", keywords: [Swift()]),
            Monster(MonsterDeck.Citizens, "robber-knight", "Robber Knight", "The Ford", 5, 4, 2, 1, 1,
                "He sold his oath and kept the armour.", armourMods: [Half(ElementType.Physical)]),

            Monster(MonsterDeck.Hollows, "hollow-armour", "Hollow Armour", "The Empty Hall", 5, 3, 2, 1, 1,
                "The visor lifts on nothing at all.", [Half(ElementType.Physical), Double(ElementType.Fire)]),
            Monster(MonsterDeck.Hollows, "barrow-wight", "Barrow Wight", "The Long Barrow", 5, 4, 3, 1, 2,
                "It keeps its gold and its grudges.", [Half(ElementType.Ice), Double(ElementType.Fire)], [Double(ElementType.Fire)], [Brutal()]),
            Monster(MonsterDeck.Hollows, "pale-lady", "The Pale Lady", "The Drowned Chapel", 4, 3, 2, 1, 1,
                "She weeps, and the water rises.", [Half(ElementType.Ice)], [Half(ElementType.Physical)], [Swift()]),

            dragon,
            Monster(MonsterDeck.Beasts, "twrch-trwyth", "Twrch Trwyth", "The Western Hills", 8, 6, 4, 2, 2,
                "The great boar carries a comb between his ears.", [Half(ElementType.Physical)], keywords: [Brutal()]),
            Monster(MonsterDeck.Beasts, "frost-wyrm", "The Frost Wyrm", "The White Fell", 8, 5, 4, 2, 2,
                "Its breath stops rivers.", [Half(ElementType.Ice), Double(ElementType.Fire)], [Half(ElementType.Ice), Double(ElementType.Fire)], [Swift()]),
        ];
    }
}

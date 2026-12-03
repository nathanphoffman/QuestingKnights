namespace QuestingKnights.Api.Models;

/// <summary>Someone you hire with Command. One simple ability, usable once per map.</summary>
public record Companion(string Slug, string Name, int Cost, ActionType Type, int Value)
{
    /// <summary>The companion as a card, so it can be played into the bar like one.</summary>
    public ActionCard ToCard() => new()
    {
        Slug = Slug, Name = Name, Variant = CardVariant.Companion, CanPlaySideways = false,
        Effects = [new() { Type = Type, Value = Value }], BasicText = $"{Type} {Value}.", PoweredText = "Once per map.",
    };
}

/// <summary>The single Companions deck.</summary>
public static class Companions
{
    public static readonly Companion[] All =
    [
        new("squire", "Loyal Squire", 2, ActionType.Block, 3),
        new("forester", "Old Forester", 2, ActionType.Move, 3),
        new("man-at-arms", "Man-at-Arms", 3, ActionType.Attack, 3),
        new("herald", "Herald", 3, ActionType.Command, 3),
        new("hermit", "Hermit", 3, ActionType.Recover, 2),
        new("ferryman", "Ferryman", 4, ActionType.Move, 5),
        new("longbowman", "Longbowman", 5, ActionType.Attack, 5),
        new("shield-maiden", "Shield Maiden", 5, ActionType.Block, 6),
    ];

    public static Companion? Find(string slug) => All.FirstOrDefault(companion => companion.Slug == slug);
}

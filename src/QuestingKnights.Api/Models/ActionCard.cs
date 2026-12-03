namespace QuestingKnights.Api.Models;

public enum ActionType { Move, Attack, Block, Command, Recover }

public enum CardVariant { Standard, Ultimate, Wound, Companion, Artifact }

/// <summary>Which character's deck the card belongs to. Null for cards like Wound.</summary>
public enum Packet { Tristan, Isolde }

/// <summary>One thing a card does, e.g. "Move 2". Hybrid cards have two.</summary>
public class CardEffect
{
    public ActionType Type { get; set; }
    public int Value { get; set; }

    /// <summary>Only matters for Attack and Block.</summary>
    public ElementType Element { get; set; }
}

public class ActionCard
{
    /// <summary>The slug of the Wound card, which every player's deck can hold.</summary>
    public const string WoundSlug = "wound";

    public int Id { get; set; }
    public string Slug { get; set; } = "";
    public string Name { get; set; } = "";
    public Packet? Packet { get; set; }
    public CardVariant Variant { get; set; }

    /// <summary>One effect normally; two for a hybrid; none for a Wound. The first effect decides the Loot used to power it.</summary>
    public List<CardEffect> Effects { get; set; } = [];

    /// <summary>Rules text. Use {blood} / {scar} for icons and *word* for italics.</summary>
    public string BasicText { get; set; } = "";
    public string PoweredText { get; set; } = "";
    public bool CanPlaySideways { get; set; }
}

namespace QuestingKnights.Api.Models;

/// <summary>Damage/hero type a modifier applies to.</summary>
public enum ElementType { Physical, Fire, Ice }

/// <summary>A small bubble under Armour or Attack, e.g. "+2 against Fire".</summary>
public class StatModifier
{
    public ElementType Type { get; set; }
    public int Value { get; set; }
}

/// <summary>A keyword chip such as Brutal or Swift, with its rules text.</summary>
public class CardKeyword
{
    public string Name { get; set; } = "";
    public string Rules { get; set; } = "";
}

public class MonsterCard
{
    public int Id { get; set; }
    public string Slug { get; set; } = "";
    public string Name { get; set; } = "";

    /// <summary>Tells the frontend which illustration to draw.</summary>
    public string ArtKey { get; set; } = "";
    public string Site { get; set; } = "";
    public string Flavour { get; set; } = "";

    public int Armour { get; set; }
    public List<StatModifier> ArmourMods { get; set; } = [];
    public int Attack { get; set; }
    public List<StatModifier> AttackMods { get; set; } = [];

    public int Renown { get; set; }
    public int Loot { get; set; }
    public int Relics { get; set; }
    public int FleeRenownLoss { get; set; }

    public List<CardKeyword> Keywords { get; set; } = [];
}

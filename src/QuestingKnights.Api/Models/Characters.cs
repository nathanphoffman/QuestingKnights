namespace QuestingKnights.Api.Models;

public record Character(string Slug, string Name, string Gender, string Epithet, string Focus);

/// <summary>The playable heroes. Their 15-card packets come later.</summary>
public static class Characters
{
    public static readonly IReadOnlyList<Character> All =
    [
        new("arthur", "Arthur", "M", "High King", "Command; boosts allies"),
        new("lancelot", "Lancelot", "M", "Peerless champion", "Heavy Attack"),
        new("gawain", "Gawain", "M", "Sun-knight", "Block; stronger early in the day"),
        new("galahad", "Galahad", "M", "Pure Grail knight", "Renown gain"),
        new("merlin", "Merlin", "M", "Archmage", "Loot manipulation, draw"),
        new("tristan", "Tristan", "M", "Swift harper-knight", "Move and Attack hybrids"),
        new("guinevere", "Guinevere", "F", "Gracious queen", "Recruiting companions"),
        new("isolde", "Isolde", "F", "Healer", "Recover"),
        new("nimue", "Nimue", "F", "Lady of the Lake", "Elemental and ranged Attack"),
        new("elaine", "Elaine of Astolat", "F", "The Lady of Shalott, seer of the mirror", "Foresight: reveals delves"),
        new("lynette", "Lynette", "F", "Intrepid guide", "Move; reaches steep spaces"),
        new("enid", "Enid", "F", "Steadfast wife of Geraint", "Endurance; bears wounds"),
    ];

    public static Character? Find(string slug) => All.FirstOrDefault(character => character.Slug == slug);
}

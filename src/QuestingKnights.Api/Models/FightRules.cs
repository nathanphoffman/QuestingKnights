namespace QuestingKnights.Api.Models;

/// <summary>The maths of a fight (see draft_plan.md).</summary>
public static class FightRules
{
    private const string Swift = "Swift";
    private const string Brutal = "Brutal";

    /// <summary>
    /// What the cards are worth for Attack or Block. A card without that effect is played sideways for 1 Physical.
    /// Each element is added up, multiplied by the monster's modifier (halves round down), then the elements are summed.
    /// </summary>
    public static int Total(IEnumerable<ActionCard> played, ActionType type, IReadOnlyCollection<StatModifier> mods) =>
        played
            .SelectMany(card => card.Effects.Any(effect => effect.Type == type)
                ? card.Effects.Where(effect => effect.Type == type)
                : [new CardEffect { Type = type, Value = 1, Element = ElementType.Physical }])
            .GroupBy(effect => effect.Element)
            .Sum(group => Multiply(group.Sum(effect => effect.Value), mods.FirstOrDefault(mod => mod.Type == group.Key)?.Value ?? 1));

    /// <summary>A modifier of 2 doubles; -2 halves.</summary>
    private static int Multiply(int points, int modifier) => modifier < 0 ? points / -modifier : points * modifier;

    /// <summary>Wounds taken for this much Block. A Swift monster attacks twice; a Brutal one deals 2 wounds per attack that gets through.</summary>
    public static int Wounds(MonsterCard monster, int block)
    {
        var attacks = Has(monster, Swift) ? 2 : 1;
        var blocked = monster.Attack > 0 ? block / monster.Attack : attacks;

        return Math.Max(0, attacks - blocked) * (Has(monster, Brutal) ? 2 : 1);
    }

    private static bool Has(MonsterCard monster, string keyword) => monster.Keywords.Any(found => found.Name == keyword);
}

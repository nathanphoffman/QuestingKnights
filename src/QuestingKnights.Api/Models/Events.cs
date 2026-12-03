namespace QuestingKnights.Api.Models;

/// <summary>One way to answer an event: this much of one symbol.</summary>
public record EventOption(ActionType Type, int Needed);

/// <summary>What an event gives or takes.</summary>
public record EventOutcome(int Renown = 0, int Loot = 0, int Wounds = 0);

/// <summary>A run-in with the locals. Meet one of the options to get the reward, or else it turns sour.</summary>
public record QuestEvent(string Slug, string Name, string Text, EventOption[] Options, EventOutcome Reward, EventOutcome Penalty);

public static class QuestEvents
{
    public static readonly QuestEvent[] All =
    [
        new("tavern-brawl", "Tavern Brawl", "A flung tankard, a broken stool, and every eye turns to you.",
            [new(ActionType.Block, 3), new(ActionType.Command, 3)], new(Loot: 1), new(Wounds: 1)),
        new("goose-thief", "The Goose Thief", "A goose, a boy and a furious widow all run past at once.",
            [new(ActionType.Move, 3), new(ActionType.Command, 2)], new(Renown: 1), new(Renown: -1)),
        new("false-relic", "The Pardoner's Relic", "He swears it is a saint's finger. The crowd waits for your verdict.",
            [new(ActionType.Command, 4), new(ActionType.Attack, 3)], new(Renown: 2), new(Loot: -1)),
        new("bridge-toll", "The Bridge Toll", "Six men with billhooks have decided the bridge is theirs.",
            [new(ActionType.Attack, 4), new(ActionType.Command, 4)], new(Renown: 1, Loot: 1), new(Loot: -2)),
        new("burning-barn", "The Burning Barn", "Smoke, shouting, and something still alive inside.",
            [new(ActionType.Move, 4), new(ActionType.Block, 4)], new(Renown: 2), new(Wounds: 1)),
        new("wedding-feast", "An Uninvited Guest", "You have wandered into a wedding, and the bride's father is not pleased.",
            [new(ActionType.Command, 3), new(ActionType.Move, 3)], new(Loot: 2), new(Renown: -1)),
        new("mad-bull", "The Miller's Bull", "It has broken its tether and it does not care who you are.",
            [new(ActionType.Block, 4), new(ActionType.Attack, 4), new(ActionType.Move, 5)], new(Renown: 1, Loot: 1), new(Wounds: 2)),
        new("witch-trial", "The Accused", "The village has built a pyre for an old woman who keeps bees.",
            [new(ActionType.Command, 5), new(ActionType.Attack, 5)], new(Renown: 3), new(Renown: -2)),
    ];

    public static QuestEvent? Find(string? slug) => All.FirstOrDefault(found => found.Slug == slug);
}

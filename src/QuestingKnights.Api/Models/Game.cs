namespace QuestingKnights.Api.Models;

public enum GameStatus { Lobby, Started, Finished }

/// <summary>Where the current turn is. A turn goes Move, then Action (on a fight tile that is Block, then Attack), then Recover, then Discard, then the redraw that ends it.</summary>
public enum TurnPhase { Move, Block, Attack, Event, Town, Hire, Recover, Discard }

/// <summary>One game of Questing Knights. For now there is a single shared game at a time.</summary>
public class Game
{
    public Guid Id { get; set; }
    public GameStatus Status { get; set; } = GameStatus.Lobby;

    /// <summary>True while the game is running, null once finished. A unique index on this keeps it to one active game.</summary>
    public bool? IsActive { get; set; } = true;
    public DateTime CreatedUtc { get; set; } = DateTime.UtcNow;
    public List<GamePlayer> Players { get; set; } = [];

    /// <summary>Keys of the biomes on this game's Quest, in order. Empty until the game starts.</summary>
    public List<string> RouteBiomes { get; set; } = [];

    /// <summary>The board tiles (4 to 11), left to right, each stored as "biome:content". Empty until the game starts.</summary>
    public List<string> BoardBiomes { get; set; } = [];

    /// <summary>
    /// The random resource token on each board tile, in the same order as BoardBiomes: a Loot name such as "camlann",
    /// or "" once someone has landed there and taken it.
    /// </summary>
    public List<string> BoardTokens { get; set; } = [];
    public TurnPhase TurnPhase { get; set; } = TurnPhase.Move;

    /// <summary>The knight whose turn it is after its move, in the Recover and Discard phases. Null during the Move phase.</summary>
    public string? TurnKnight { get; set; }

    /// <summary>Slug of the monster being fought, in the Block and Attack phases. Null otherwise.</summary>
    public string? FightMonster { get; set; }

    /// <summary>Events in the order they will happen; a drawn one goes to the bottom.</summary>
    public List<string> EventDeck { get; set; } = [];

    /// <summary>The event being answered, in the Event phase.</summary>
    public string? CurrentEvent { get; set; }

    /// <summary>The tile's own action, which waits until the event is over.</summary>
    public TurnPhase AfterEvent { get; set; }

    /// <summary>Monsters still to fight after this one (the Witch Tower has 2).</summary>
    public List<string> NextMonsters { get; set; } = [];

    /// <summary>True in a Witch Tower: beating every monster wins an artifact.</summary>
    public bool FightForArtifact { get; set; }

    /// <summary>Companions nobody has hired.</summary>
    public List<string> CompanionDeck { get; set; } = [];

    /// <summary>The companions on offer in the Hire phase.</summary>
    public List<string> CompanionOffer { get; set; } = [];

    /// <summary>The shared Scar pile: wounds that were healed with Recover. Every 5 cost the fellowship 1 renown at the end of the game.</summary>
    public int Scars { get; set; }
}

public class GamePlayer
{
    public int Id { get; set; }
    public Guid GameId { get; set; }
    public string UserId { get; set; } = "";
    public AppUser User { get; set; } = null!;
    public DateTime JoinedUtc { get; set; } = DateTime.UtcNow;
    public List<CharacterPick> Picks { get; set; } = [];

    /// <summary>Slugs of the action cards in this player's hand, in order. Empty until the game starts.</summary>
    public List<string> HandCardSlugs { get; set; } = [];

    /// <summary>Slugs of the cards still to be drawn, top of the deck first. It never reshuffles on its own.</summary>
    public List<string> DrawPileSlugs { get; set; } = [];

    /// <summary>Slugs of the cards that have been used, oldest first.</summary>
    public List<string> DiscardSlugs { get; set; } = [];

    /// <summary>How much of each Loot this player carries, in LootKind order (Albion, Camlann, Celyddon, Camelot, Avalon).</summary>
    public int[] Loot { get; set; } = new int[LootRules.KindCount];

    /// <summary>Won by beating monsters, lost by fleeing them. Can go below zero.</summary>
    public int Renown { get; set; }

    public List<string> Companions { get; set; } = [];

    /// <summary>Companions already used on this map.</summary>
    public List<string> UsedCompanions { get; set; } = [];
}

/// <summary>A hero a player has chosen. Each hero can be chosen by only one player per game.</summary>
public class CharacterPick
{
    public int Id { get; set; }
    public Guid GameId { get; set; }
    public int GamePlayerId { get; set; }
    public string CharacterSlug { get; set; } = "";
    public DateTime PickedUtc { get; set; } = DateTime.UtcNow;

    /// <summary>Where this knight stands: 0 is the start tile, 1 the first board tile.</summary>
    public int Position { get; set; }

    /// <summary>
    /// Breaks ties between knights on the same tile: the higher number arrived more recently and moves first.
    /// At the start this is set so players take turns in seat order (everyone's first knight, then everyone's second).
    /// </summary>
    public int Arrival { get; set; }
}

namespace QuestingKnights.Api.Models;

public enum GameStatus { Lobby, Started, Finished }

/// <summary>One game of Grail Quest. For now there is a single shared game at a time.</summary>
public class Game
{
    public Guid Id { get; set; }
    public GameStatus Status { get; set; } = GameStatus.Lobby;
    /// <summary>True while the game is running, null once finished. A unique index on this keeps it to one active game.</summary>
    public bool? IsActive { get; set; } = true;
    public DateTime CreatedUtc { get; set; } = DateTime.UtcNow;
    public List<GamePlayer> Players { get; set; } = [];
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
}

/// <summary>A hero a player has chosen. Each hero can be chosen by only one player per game.</summary>
public class CharacterPick
{
    public int Id { get; set; }
    public Guid GameId { get; set; }
    public int GamePlayerId { get; set; }
    public string CharacterSlug { get; set; } = "";
    public DateTime PickedUtc { get; set; } = DateTime.UtcNow;
}

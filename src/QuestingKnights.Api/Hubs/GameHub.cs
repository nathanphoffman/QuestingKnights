using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace QuestingKnights.Api.Hubs;

/// <summary>Placeholder for real-time multiplayer. No game messages yet.</summary>
[Authorize]
public class GameHub : Hub
{
}

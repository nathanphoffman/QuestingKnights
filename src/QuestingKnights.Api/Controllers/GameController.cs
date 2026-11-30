using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using QuestingKnights.Api.Hubs;
using QuestingKnights.Api.Models;
using QuestingKnights.Api.Services;

namespace QuestingKnights.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/game")]
public class GameController(GameService game, UserManager<AppUser> users, IHubContext<GameHub> hub) : ControllerBase
{
    private string UserId => users.GetUserId(User)!;

    /// <summary>The current game: lobby or started, who has joined and which heroes are taken.</summary>
    [HttpGet]
    public async Task<ActionResult<GameState>> Get(CancellationToken ct) => await game.GetStateAsync(UserId, ct);

    [HttpPost("join")]
    public Task<ActionResult<GameState>> Join(CancellationToken ct) => Change(() => game.JoinAsync(UserId, ct), ct);

    [HttpPost("leave")]
    public Task<ActionResult<GameState>> Leave(CancellationToken ct) => Change(() => game.LeaveAsync(UserId, ct), ct);

    /// <summary>Choose a hero. Each player picks 2; a hero can only be taken by one player.</summary>
    [HttpPut("heroes/{slug}")]
    public Task<ActionResult<GameState>> Pick(string slug, CancellationToken ct) =>
        Change(() => game.PickAsync(UserId, slug, ct), ct);

    [HttpDelete("heroes/{slug}")]
    public Task<ActionResult<GameState>> Unpick(string slug, CancellationToken ct) =>
        Change(() => game.UnpickAsync(UserId, slug, ct), ct);

    [HttpPost("start")]
    public Task<ActionResult<GameState>> Start(CancellationToken ct) => Change(() => game.StartAsync(UserId, ct), ct);

    [HttpPost("end")]
    public Task<ActionResult<GameState>> End(CancellationToken ct) => Change(() => game.EndAsync(UserId, ct), ct);

    /// <summary>My hand of action cards for the running game.</summary>
    [HttpGet("hand")]
    public async Task<ActionResult<IReadOnlyList<ActionCard>>> Hand(CancellationToken ct) =>
        Ok(await game.GetHandAsync(UserId, ct));

    /// <summary>Runs a change, tells every connected player something changed, and returns the new state.</summary>
    private async Task<ActionResult<GameState>> Change(Func<Task> action, CancellationToken ct)
    {
        try
        {
            await action();
        }
        catch (GameRuleException e)
        {
            return Conflict(new { message = e.Message });
        }
        await hub.Clients.All.SendAsync("gameChanged", cancellationToken: ct);
        return await game.GetStateAsync(UserId, ct);
    }
}

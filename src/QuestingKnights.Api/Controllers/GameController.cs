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
public class GameController(GameService game, UserManager<AppUser> users, IHubContext<GameHub> hubContext) : ControllerBase
{
    /// <summary>The message every connected player gets when the game changes, so they refresh.</summary>
    private const string GameChangedEvent = "gameChanged";

    private string UserId => users.GetUserId(User)!;

    /// <summary>The current game: lobby or started, who has joined and which heroes are taken.</summary>
    [HttpGet]
    public async Task<ActionResult<GameState>> Get(CancellationToken cancellationToken) => await game.GetStateAsync(UserId, cancellationToken);

    [HttpPost("join")]
    public Task<ActionResult<GameState>> Join(CancellationToken cancellationToken) => Change(() => game.JoinAsync(UserId, cancellationToken), cancellationToken);

    [HttpPost("leave")]
    public Task<ActionResult<GameState>> Leave(CancellationToken cancellationToken) => Change(() => game.LeaveAsync(UserId, cancellationToken), cancellationToken);

    /// <summary>Choose a hero. Each player picks 2; a hero can only be taken by one player.</summary>
    [HttpPut("heroes/{slug}")]
    public Task<ActionResult<GameState>> Pick(string slug, CancellationToken cancellationToken) =>
        Change(() => game.PickAsync(UserId, slug, cancellationToken), cancellationToken);

    [HttpDelete("heroes/{slug}")]
    public Task<ActionResult<GameState>> Unpick(string slug, CancellationToken cancellationToken) =>
        Change(() => game.UnpickAsync(UserId, slug, cancellationToken), cancellationToken);

    [HttpPost("start")]
    public Task<ActionResult<GameState>> Start(CancellationToken cancellationToken) => Change(() => game.StartAsync(UserId, cancellationToken), cancellationToken);

    [HttpPost("end")]
    public Task<ActionResult<GameState>> End(CancellationToken cancellationToken) => Change(() => game.EndAsync(UserId, cancellationToken), cancellationToken);

    /// <summary>My hand of action cards for the running game, with how many are left to draw and my discard pile.</summary>
    [HttpGet("hand")]
    public async Task<ActionResult<HandState>> Hand(CancellationToken cancellationToken) =>
        Ok(await game.GetHandStateAsync(UserId, cancellationToken));

    public record MoveRequest(string Hero, int Tile, string[] Slugs);

    /// <summary>
    /// Move one of my knights to a tile: the first half of a turn. With cards it is a paid move; with no cards it is a
    /// wander (open tiles only, token only); the end tile is free. Everyone is told so they see the knight move.
    /// </summary>
    [HttpPost("move")]
    public async Task<ActionResult<MoveResult>> Move(MoveRequest request, CancellationToken cancellationToken)
    {
        string[] gained;

        try
        {
            gained = await game.MoveAsync(UserId, request.Hero, request.Tile, request.Slugs ?? [], cancellationToken);
        }
        catch (GameRuleException ruleBroken)
        {
            return Conflict(new { message = ruleBroken.Message });
        }

        await hubContext.Clients.All.SendAsync(GameChangedEvent, cancellationToken: cancellationToken);

        return Ok(new MoveResult(await game.GetStateAsync(UserId, cancellationToken), await game.GetHandStateAsync(UserId, cancellationToken), gained));
    }

    public record RecoverRequest(string[] Slugs, string Mode);

    /// <summary>Recover: play Recover cards to draw that many cards ("draw") or remove that many wounds ("wounds"), or move on without ("skip").</summary>
    [HttpPost("recover")]
    public async Task<ActionResult<MoveResult>> Recover(RecoverRequest request, CancellationToken cancellationToken)
    {
        try
        {
            await game.RecoverAsync(UserId, request.Slugs ?? [], request.Mode ?? "", cancellationToken);
        }
        catch (GameRuleException ruleBroken)
        {
            return Conflict(new { message = ruleBroken.Message });
        }

        await hubContext.Clients.All.SendAsync(GameChangedEvent, cancellationToken: cancellationToken);

        return Ok(new MoveResult(await game.GetStateAsync(UserId, cancellationToken), await game.GetHandStateAsync(UserId, cancellationToken), []));
    }

    public record TownRequest(string Mode);

    /// <summary>A Town's free Recover: "draw", "wounds" or "skip".</summary>
    [HttpPost("town")]
    public Task<ActionResult<MoveResult>> Town(TownRequest request, CancellationToken cancellationToken) =>
        Fight(async () => { await game.TownRecoverAsync(UserId, request.Mode ?? "", cancellationToken); return new FightResult("", []); }, cancellationToken);

    public record HireRequest(string[] Companions, string[] Slugs);

    /// <summary>Hire companions on offer, paying with Command cards. Empty lists hire nobody.</summary>
    [HttpPost("hire")]
    public Task<ActionResult<MoveResult>> Hire(HireRequest request, CancellationToken cancellationToken) =>
        Fight(async () => { await game.HireAsync(UserId, request.Companions ?? [], request.Slugs ?? [], cancellationToken); return new FightResult("", []); }, cancellationToken);

    public record EventRequest(ActionType Type, string[] Slugs);

    /// <summary>Answer an event with one of its symbols. No cards takes the penalty.</summary>
    [HttpPost("event")]
    public Task<ActionResult<MoveResult>> Event(EventRequest request, CancellationToken cancellationToken) =>
        Fight(() => game.AnswerEventAsync(UserId, request.Type, request.Slugs ?? [], cancellationToken), cancellationToken);

    public record FightRequest(string[] Slugs);

    /// <summary>Fight, first half: the cards played to Block (none is fine).</summary>
    [HttpPost("block")]
    public Task<ActionResult<MoveResult>> Block(FightRequest request, CancellationToken cancellationToken) =>
        Fight(() => game.BlockAsync(UserId, request.Slugs ?? [], cancellationToken), cancellationToken);

    /// <summary>Fight, second half: the cards played to Attack (none means flee).</summary>
    [HttpPost("attack")]
    public Task<ActionResult<MoveResult>> Attack(FightRequest request, CancellationToken cancellationToken) =>
        Fight(() => game.AttackAsync(UserId, request.Slugs ?? [], cancellationToken), cancellationToken);

    private async Task<ActionResult<MoveResult>> Fight(Func<Task<FightResult>> action, CancellationToken cancellationToken)
    {
        FightResult result;

        try
        {
            result = await action();
        }
        catch (GameRuleException ruleBroken)
        {
            return Conflict(new { message = ruleBroken.Message });
        }

        await hubContext.Clients.All.SendAsync(GameChangedEvent, cancellationToken: cancellationToken);

        return Ok(new MoveResult(await game.GetStateAsync(UserId, cancellationToken), await game.GetHandStateAsync(UserId, cancellationToken), result.Gained, result.Report));
    }

    public record EndTurnRequest(string[] Discard);

    /// <summary>End my turn: discard the cards listed (none is fine), then my hand is drawn back up to 5.</summary>
    [HttpPost("end-turn")]
    public async Task<ActionResult<MoveResult>> EndTurn(EndTurnRequest request, CancellationToken cancellationToken)
    {
        try
        {
            await game.EndTurnAsync(UserId, request.Discard ?? [], cancellationToken);
        }
        catch (GameRuleException ruleBroken)
        {
            return Conflict(new { message = ruleBroken.Message });
        }

        await hubContext.Clients.All.SendAsync(GameChangedEvent, cancellationToken: cancellationToken);

        return Ok(new MoveResult(await game.GetStateAsync(UserId, cancellationToken), await game.GetHandStateAsync(UserId, cancellationToken), []));
    }

    /// <summary>Runs a change, tells every connected player something changed, and returns the new state.</summary>
    private async Task<ActionResult<GameState>> Change(Func<Task> action, CancellationToken cancellationToken)
    {
        try
        {
            await action();
        }
        catch (GameRuleException ruleBroken)
        {
            return Conflict(new { message = ruleBroken.Message });
        }

        await hubContext.Clients.All.SendAsync(GameChangedEvent, cancellationToken: cancellationToken);

        return await game.GetStateAsync(UserId, cancellationToken);
    }
}

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuestingKnights.Api.Models;
using QuestingKnights.Api.Services;

namespace QuestingKnights.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/cards")]
public class CardsController(ICardService cards) : ControllerBase
{
    /// <summary>The player's current hand of action cards.</summary>
    [HttpGet("hand")]
    public async Task<ActionResult<IReadOnlyList<ActionCard>>> GetHand(CancellationToken ct = default) =>
        Ok(await cards.GetHandAsync(ct));
}

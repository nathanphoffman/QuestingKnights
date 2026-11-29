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
    /// <summary>The player's current hand of cards.</summary>
    [HttpGet("hand")]
    public async Task<ActionResult<IReadOnlyList<MonsterCard>>> GetHand([FromQuery] int size = 7, CancellationToken ct = default)
    {
        size = Math.Clamp(size, 1, 12);
        return Ok(await cards.GetHandAsync(size, ct));
    }
}

using Microsoft.AspNetCore.Mvc;
using Moq;
using QuestingKnights.Api.Controllers;
using QuestingKnights.Api.Models;
using QuestingKnights.Api.Services;

namespace QuestingKnights.Tests;

public class CardsControllerTests
{
    [Fact]
    public async Task GetHand_returns_the_hand_from_the_service()
    {
        var hand = new List<ActionCard> { new() { Name = "Swift Blade" }, new() { Name = "Forest Road" } };
        var service = new Mock<ICardService>();
        service.Setup(s => s.GetHandAsync(It.IsAny<CancellationToken>())).ReturnsAsync(hand);

        var result = await new CardsController(service.Object).GetHand();

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        Assert.Equal(hand, ok.Value);
    }
}

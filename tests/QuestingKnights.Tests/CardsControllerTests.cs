using Microsoft.AspNetCore.Mvc;
using Moq;
using QuestingKnights.Api.Controllers;
using QuestingKnights.Api.Models;
using QuestingKnights.Api.Services;

namespace QuestingKnights.Tests;

public class CardsControllerTests
{
    [Theory]
    [InlineData(0, 1)]    // too small -> clamped up
    [InlineData(7, 7)]
    [InlineData(500, 12)] // too big -> clamped down
    public async Task GetHand_clamps_the_requested_size(int requested, int expected)
    {
        var service = new Mock<ICardService>();
        service.Setup(s => s.GetHandAsync(It.IsAny<int>(), It.IsAny<CancellationToken>()))
               .ReturnsAsync([new MonsterCard { Name = "The Red Dragon" }]);

        var result = await new CardsController(service.Object).GetHand(requested);

        Assert.IsType<OkObjectResult>(result.Result);
        service.Verify(s => s.GetHandAsync(expected, It.IsAny<CancellationToken>()), Times.Once);
    }
}

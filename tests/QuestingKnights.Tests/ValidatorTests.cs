using QuestingKnights.Api.Validators;

namespace QuestingKnights.Tests;

public class ValidatorTests
{
    private readonly RegisterRequestValidator _register = new();

    [Fact]
    public void Register_accepts_good_input() =>
        Assert.True(_register.Validate(new RegisterRequest("sir_lancelot", "l@camelot.uk", "longenough1")).IsValid);

    [Theory]
    [InlineData("ab", "a@b.co", "longenough1")]        // name too short
    [InlineData("good name", "a@b.co", "longenough1")] // space in name
    [InlineData("gooduser", "not-an-email", "longenough1")]
    [InlineData("gooduser", "a@b.co", "short")]
    public void Register_rejects_bad_input(string name, string email, string password) =>
        Assert.False(_register.Validate(new RegisterRequest(name, email, password)).IsValid);
}

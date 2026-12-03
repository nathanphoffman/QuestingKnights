using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using QuestingKnights.Api.Models;
using QuestingKnights.Api.Validators;

namespace QuestingKnights.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(
    UserManager<AppUser> users,
    SignInManager<AppUser> signIn,
    QuestingKnights.Api.Services.GameService game,
    IValidator<RegisterRequest> registerValidator,
    IValidator<LoginRequest> loginValidator) : ControllerBase
{
    [HttpPost("register")]
    public async Task<ActionResult<UserDto>> Register(RegisterRequest request)
    {
        var check = await registerValidator.ValidateAsync(request);

        if (!check.IsValid) return ValidationProblem(ToModelState(check));

        var user = new AppUser { UserName = request.UserName, Email = request.Email };
        var result = await users.CreateAsync(user, request.Password);

        if (!result.Succeeded)
        {
            foreach (var error in result.Errors) ModelState.AddModelError(error.Code, error.Description);

            return ValidationProblem(ModelState);
        }

        await signIn.SignInAsync(user, isPersistent: true);

        return Ok(ToDto(user));
    }

    /// <summary>Solo play: makes a throwaway guest knight and signs it in, so no sign-up is needed.</summary>
    [HttpPost("guest")]
    public async Task<ActionResult<UserDto>> Guest()
    {
        var id = Guid.NewGuid().ToString("N");
        var user = new AppUser { UserName = $"Guest-{id[..8]}", Email = $"{id}{AuthRules.GuestEmailDomain}" };
        var result = await users.CreateAsync(user, $"{id}Aa1!");

        if (!result.Succeeded) return Problem("Could not start a solo game.");

        await game.ClearGuestGameAsync();
        await signIn.SignInAsync(user, isPersistent: true);

        return Ok(ToDto(user));
    }

    [HttpPost("login")]
    public async Task<ActionResult<UserDto>> Login(LoginRequest request)
    {
        var check = await loginValidator.ValidateAsync(request);

        if (!check.IsValid) return ValidationProblem(ToModelState(check));

        var user = await users.FindByNameAsync(request.UserNameOrEmail)
                   ?? await users.FindByEmailAsync(request.UserNameOrEmail);

        if (user is null) return Unauthorized(new { message = "Wrong name or password." });

        var result = await signIn.PasswordSignInAsync(user, request.Password, isPersistent: true, lockoutOnFailure: true);

        if (result.IsLockedOut) return StatusCode(StatusCodes.Status429TooManyRequests, new { message = "Too many attempts. Try again in a few minutes." });

        if (!result.Succeeded) return Unauthorized(new { message = "Wrong name or password." });

        return Ok(ToDto(user));
    }

    [Authorize]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await signIn.SignOutAsync();

        return NoContent();
    }

    /// <summary>Who am I? The frontend calls this on load to see if the cookie is still good.</summary>
    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me()
    {
        var user = await users.GetUserAsync(User);

        return user is null ? Unauthorized() : Ok(ToDto(user));
    }

    private static UserDto ToDto(AppUser user) => new(user.Id, user.UserName!, user.Email!);

    private ModelStateDictionary ToModelState(FluentValidation.Results.ValidationResult result)
    {
        var state = new ModelStateDictionary();

        foreach (var failure in result.Errors) state.AddModelError(failure.PropertyName, failure.ErrorMessage);

        return state;
    }
}

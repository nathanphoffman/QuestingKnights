using FluentValidation;

namespace QuestingKnights.Api.Validators;

/// <summary>The sign-in rules, shared by the validators and the Identity setup in Program.cs.</summary>
public static class AuthRules
{
    public const int MinPasswordLength = 8;
    public const int MinUserNameLength = 3;
    public const int MaxUserNameLength = 24;
    public const int MaxFailedLogins = 5;
    public const int CookieDays = 14;
    public const string GuestEmailDomain = "@guest.invalid";

    public static bool IsGuest(string? email) => email?.EndsWith(GuestEmailDomain, StringComparison.OrdinalIgnoreCase) == true;
}

public record RegisterRequest(string UserName, string Email, string Password);
public record LoginRequest(string UserNameOrEmail, string Password);
public record UserDto(string Id, string UserName, string Email);

public class RegisterRequestValidator : AbstractValidator<RegisterRequest>
{
    public RegisterRequestValidator()
    {
        // The pattern allows letters, digits, dot, dash and underscore only.
        RuleFor(request => request.UserName).NotEmpty().Length(AuthRules.MinUserNameLength, AuthRules.MaxUserNameLength).Matches("^[A-Za-z0-9_.-]+$")
            .WithMessage("Use letters, numbers, dots, dashes or underscores only.");
        RuleFor(request => request.Email).NotEmpty().EmailAddress();
        RuleFor(request => request.Password).NotEmpty().MinimumLength(AuthRules.MinPasswordLength);
    }
}

public class LoginRequestValidator : AbstractValidator<LoginRequest>
{
    public LoginRequestValidator()
    {
        RuleFor(request => request.UserNameOrEmail).NotEmpty();
        RuleFor(request => request.Password).NotEmpty();
    }
}

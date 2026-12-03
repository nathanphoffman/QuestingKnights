using FluentValidation;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using QuestingKnights.Api.Data;
using QuestingKnights.Api.Hubs;
using QuestingKnights.Api.Models;
using QuestingKnights.Api.Services;
using QuestingKnights.Api.Validators;
using Serilog;

Log.Logger = new LoggerConfiguration().WriteTo.Console().CreateBootstrapLogger();

var builder = WebApplication.CreateBuilder(args);

builder.Host.UseSerilog((context, services, configuration) => configuration
    .ReadFrom.Configuration(context.Configuration)
    .ReadFrom.Services(services)
    .WriteTo.Console());

// Railway tells us which port to listen on.
if (Environment.GetEnvironmentVariable("PORT") is { Length: > 0 } port)
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");

// --- Database (PostgreSQL via EF Core) ---
// Solo mode: no database, everything lives in memory and is lost on restart.
// On when SOLO_MODE=true, or when no database is configured at all.
var rawConnection = Environment.GetEnvironmentVariable("DATABASE_URL")
                    ?? builder.Configuration.GetConnectionString("Default");
var soloMode = string.Equals(Environment.GetEnvironmentVariable("SOLO_MODE"), "true", StringComparison.OrdinalIgnoreCase)
               || string.IsNullOrEmpty(rawConnection);

builder.Services.AddDbContext<AppDbContext>(options =>
{
    if (soloMode) options.UseInMemoryDatabase("questingknights-solo");
    else options.UseNpgsql(DatabaseUrl.ToConnectionString(rawConnection!));
});

// --- Login (ASP.NET Core Identity, cookie based) ---
builder.Services.AddIdentity<AppUser, IdentityRole>(options =>
    {
        options.Password.RequiredLength = AuthRules.MinPasswordLength;
        options.Password.RequireNonAlphanumeric = false;
        options.Password.RequireUppercase = false;
        options.Password.RequireDigit = false;
        options.User.RequireUniqueEmail = true;
        options.Lockout.MaxFailedAccessAttempts = AuthRules.MaxFailedLogins;
    })
    .AddEntityFrameworkStores<AppDbContext>();

builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.Name = "qk.auth";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Lax;
    options.ExpireTimeSpan = TimeSpan.FromDays(AuthRules.CookieDays);
    options.SlidingExpiration = true;

    // Each handler gets the request context and replies with just a status code.
    // An API should answer 401/403, not redirect to a login page.
    options.Events.OnRedirectToLogin = context => AnswerWith(context, StatusCodes.Status401Unauthorized);
    options.Events.OnRedirectToAccessDenied = context => AnswerWith(context, StatusCodes.Status403Forbidden);
});

builder.Services.AddDataProtection()
    .SetApplicationName("QuestingKnights")
    .PersistKeysToDbContext<AppDbContext>();

// Railway terminates HTTPS in front of us; trust its forwarded headers.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

builder.Services.AddValidatorsFromAssemblyContaining<Program>();
builder.Services.AddScoped<GameService>();
builder.Services.AddControllers()
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(
        new System.Text.Json.Serialization.JsonStringEnumConverter(System.Text.Json.JsonNamingPolicy.CamelCase)));
builder.Services.AddSignalR();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var webApp = builder.Build();

webApp.UseForwardedHeaders();
webApp.UseSerilogRequestLogging();

// Create/upgrade tables and add the starter card on every boot.
using (var scope = webApp.Services.CreateScope())
{
    var database = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    if (soloMode) await database.Database.EnsureCreatedAsync();
    else await database.Database.MigrateAsync();
    await DbSeeder.SeedAsync(database);
}

webApp.UseSwagger();
webApp.UseSwaggerUI();

// Serves the built React webApp from wwwroot.
webApp.UseDefaultFiles();
webApp.UseStaticFiles();

webApp.UseAuthentication();
webApp.UseAuthorization();

webApp.MapControllers();
webApp.MapHub<GameHub>("/hubs/game");
webApp.MapGet("/healthz", () => Results.Ok("ok"));
webApp.MapFallbackToFile("index.html");

webApp.Run();

public partial class Program
{
    /// <summary>Ends the request with just a status code.</summary>
    private static Task AnswerWith(RedirectContext<CookieAuthenticationOptions> context, int statusCode)
    {
        context.Response.StatusCode = statusCode;

        return Task.CompletedTask;
    }
}

using Microsoft.AspNetCore.Identity;

namespace QuestingKnights.Api.Models;

public class AppUser : IdentityUser
{
    public DateTime CreatedUtc { get; set; } = DateTime.UtcNow;
}

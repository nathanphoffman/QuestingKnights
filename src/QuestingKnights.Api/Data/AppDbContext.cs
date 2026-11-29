using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using QuestingKnights.Api.Models;

namespace QuestingKnights.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options)
    : IdentityDbContext<AppUser>(options), IDataProtectionKeyContext
{
    public DbSet<MonsterCard> MonsterCards => Set<MonsterCard>();
    public DbSet<ActionCard> ActionCards => Set<ActionCard>();

    // Lets login cookies survive redeploys (keys live in the database, not the container).
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<MonsterCard>(card =>
        {
            card.HasIndex(c => c.Slug).IsUnique();
            card.Property(c => c.Slug).HasMaxLength(64);
            card.Property(c => c.Name).HasMaxLength(128);

            // Small lists are stored as jsonb columns on the card row.
            card.OwnsMany(c => c.ArmourMods, b => b.ToJson());
            card.OwnsMany(c => c.AttackMods, b => b.ToJson());
            card.OwnsMany(c => c.Keywords, b => b.ToJson());
        });

        builder.Entity<ActionCard>(card =>
        {
            card.HasIndex(c => c.Slug).IsUnique();
            card.Property(c => c.Slug).HasMaxLength(64);
            card.Property(c => c.Name).HasMaxLength(128);
            card.Property(c => c.Variant).HasConversion<string>().HasMaxLength(16);
            card.Property(c => c.Packet).HasConversion<string>().HasMaxLength(16);
            card.OwnsMany(c => c.Effects, b => b.ToJson());
        });
    }
}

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
    public DbSet<Game> Games => Set<Game>();
    public DbSet<GamePlayer> GamePlayers => Set<GamePlayer>();
    public DbSet<CharacterPick> CharacterPicks => Set<CharacterPick>();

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

        builder.Entity<Game>(game =>
        {
            game.Property(g => g.Status).HasConversion<string>().HasMaxLength(16);
            game.Property(g => g.TurnPhase).HasConversion<string>().HasMaxLength(16);
            game.Property(g => g.TurnKnight).HasMaxLength(32);

            // Only one game can be active at a time (finished games have IsActive = null, which is allowed many times).
            game.HasIndex(g => g.IsActive).IsUnique();
            game.HasMany(g => g.Players).WithOne().HasForeignKey(p => p.GameId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<GamePlayer>(player =>
        {
            player.HasIndex(p => new { p.GameId, p.UserId }).IsUnique();
            player.HasOne(p => p.User).WithMany().HasForeignKey(p => p.UserId).OnDelete(DeleteBehavior.Cascade);
            player.HasMany(p => p.Picks).WithOne().HasForeignKey(c => c.GamePlayerId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<CharacterPick>(pick =>
        {
            pick.Property(c => c.CharacterSlug).HasMaxLength(32);

            // The lock: a hero can be picked once per game, enforced by the database even if two players click at once.
            pick.HasIndex(c => new { c.GameId, c.CharacterSlug }).IsUnique();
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

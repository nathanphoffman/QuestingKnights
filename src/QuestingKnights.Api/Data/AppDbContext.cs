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

    private const int SlugLength = 64;
    private const int NameLength = 128;
    private const int EnumTextLength = 16;
    private const int HeroSlugLength = 32;

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        // JSON columns are a relational feature; the in-memory (solo) provider stores owned lists directly.
        var useJson = Database.IsRelational();

        // Each block below sets up one table. The inner lambdas just name the property being configured.

        builder.Entity<MonsterCard>(cardBuilder =>
        {
            cardBuilder.HasIndex(card => card.Slug).IsUnique();
            cardBuilder.Property(card => card.Slug).HasMaxLength(SlugLength);
            cardBuilder.Property(card => card.Name).HasMaxLength(NameLength);

            // Small lists are stored as jsonb columns on the card row.
            cardBuilder.OwnsMany(card => card.ArmourMods, owned => { if (useJson) owned.ToJson(); });
            cardBuilder.OwnsMany(card => card.AttackMods, owned => { if (useJson) owned.ToJson(); });
            cardBuilder.OwnsMany(card => card.Keywords, owned => { if (useJson) owned.ToJson(); });
        });

        builder.Entity<Game>(gameBuilder =>
        {
            gameBuilder.Property(game => game.Status).HasConversion<string>().HasMaxLength(EnumTextLength);
            gameBuilder.Property(game => game.TurnPhase).HasConversion<string>().HasMaxLength(EnumTextLength);
            gameBuilder.Property(game => game.TurnKnight).HasMaxLength(HeroSlugLength);

            // Only one game can be active at a time (finished games have IsActive = null, which is allowed many times).
            gameBuilder.HasIndex(game => game.IsActive).IsUnique();
            gameBuilder.HasMany(game => game.Players).WithOne().HasForeignKey(player => player.GameId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<GamePlayer>(playerBuilder =>
        {
            playerBuilder.HasIndex(player => new { player.GameId, player.UserId }).IsUnique();
            playerBuilder.HasOne(player => player.User).WithMany().HasForeignKey(player => player.UserId).OnDelete(DeleteBehavior.Cascade);
            playerBuilder.HasMany(player => player.Picks).WithOne().HasForeignKey(pick => pick.GamePlayerId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<CharacterPick>(pickBuilder =>
        {
            pickBuilder.Property(pick => pick.CharacterSlug).HasMaxLength(HeroSlugLength);

            // The lock: a hero can be picked once per game, enforced by the database even if two players click at once.
            pickBuilder.HasIndex(pick => new { pick.GameId, pick.CharacterSlug }).IsUnique();
        });

        builder.Entity<ActionCard>(cardBuilder =>
        {
            cardBuilder.HasIndex(card => card.Slug).IsUnique();
            cardBuilder.Property(card => card.Slug).HasMaxLength(SlugLength);
            cardBuilder.Property(card => card.Name).HasMaxLength(NameLength);
            cardBuilder.Property(card => card.Variant).HasConversion<string>().HasMaxLength(EnumTextLength);
            cardBuilder.Property(card => card.Packet).HasConversion<string>().HasMaxLength(EnumTextLength);
            cardBuilder.OwnsMany(card => card.Effects, owned => { if (useJson) owned.ToJson(); });
        });
    }
}

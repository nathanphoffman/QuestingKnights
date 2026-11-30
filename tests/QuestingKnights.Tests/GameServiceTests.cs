using Microsoft.EntityFrameworkCore;
using Npgsql;
using QuestingKnights.Api.Data;
using QuestingKnights.Api.Models;
using QuestingKnights.Api.Services;
using Testcontainers.PostgreSql;

namespace QuestingKnights.Tests;

/// <summary>One real PostgreSQL in Docker shared by the tests; each test gets its own empty database.</summary>
public class PostgresFixture : IAsyncLifetime
{
    private readonly PostgreSqlContainer _container = new PostgreSqlBuilder("postgres:17-alpine").Build();

    public Task InitializeAsync() => _container.StartAsync();
    public Task DisposeAsync() => _container.DisposeAsync().AsTask();

    public async Task<string> NewDatabaseAsync()
    {
        var name = "t" + Guid.NewGuid().ToString("N");
        await using var admin = new NpgsqlConnection(_container.GetConnectionString());
        await admin.OpenAsync();
        await using var cmd = new NpgsqlCommand($"create database {name}", admin);
        await cmd.ExecuteNonQueryAsync();
        return new NpgsqlConnectionStringBuilder(_container.GetConnectionString()) { Database = name }.ConnectionString;
    }
}

public class GameServiceTests(PostgresFixture pg) : IClassFixture<PostgresFixture>
{
    private string? _connection;

    private async Task<AppDbContext> NewContextAsync()
    {
        _connection ??= await pg.NewDatabaseAsync();
        var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(_connection).Options);
        await db.Database.MigrateAsync();
        await DbSeeder.SeedAsync(db);
        return db;
    }

    private static async Task<string> AddUserAsync(AppDbContext db, string name)
    {
        var user = new AppUser { Id = Guid.NewGuid().ToString(), UserName = name, NormalizedUserName = name.ToUpperInvariant() };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user.Id;
    }

    [Fact]
    public async Task A_player_can_choose_two_heroes_but_not_a_third()
    {
        await using var db = await NewContextAsync();
        var svc = new GameService(db);
        var me = await AddUserAsync(db, "lancelot");

        await svc.JoinAsync(me);
        await svc.PickAsync(me, "arthur");
        await svc.PickAsync(me, "merlin");
        var ex = await Assert.ThrowsAsync<GameRuleException>(() => svc.PickAsync(me, "isolde"));

        Assert.Contains("2 heroes", ex.Message);
        var state = await svc.GetStateAsync(me);
        Assert.Equal(["arthur", "merlin"], state.Players.Single().Heroes);
        Assert.True(state.CanStart);
    }

    [Fact]
    public async Task A_hero_chosen_by_one_player_is_locked_for_the_others_until_put_back()
    {
        await using var db = await NewContextAsync();
        var svc = new GameService(db);
        var a = await AddUserAsync(db, "alice");
        var b = await AddUserAsync(db, "bob");
        await svc.JoinAsync(a);
        await svc.JoinAsync(b);
        await svc.PickAsync(a, "tristan");

        var ex = await Assert.ThrowsAsync<GameRuleException>(() => svc.PickAsync(b, "tristan"));
        Assert.Contains("alice", ex.Message);
        Assert.Equal(a, (await svc.GetStateAsync(b)).Characters.Single(c => c.Slug == "tristan").TakenBy);

        await svc.UnpickAsync(a, "tristan");
        await svc.PickAsync(b, "tristan"); // free again
        Assert.Equal(b, (await svc.GetStateAsync(a)).Characters.Single(c => c.Slug == "tristan").TakenBy);
    }

    [Fact]
    public async Task Two_players_grabbing_the_same_hero_at_once_cannot_both_get_it()
    {
        var connection = await pg.NewDatabaseAsync();
        _connection = connection;
        await using var setup = await NewContextAsync();
        var a = await AddUserAsync(setup, "alice");
        var b = await AddUserAsync(setup, "bob");
        var svc = new GameService(setup);
        await svc.JoinAsync(a);
        await svc.JoinAsync(b);

        async Task<bool> TryPick(string user)
        {
            await using var db = await NewContextAsync();
            try { await new GameService(db).PickAsync(user, "nimue"); return true; }
            catch (GameRuleException) { return false; }
        }
        var results = await Task.WhenAll(TryPick(a), TryPick(b));

        Assert.Single(results, ok => ok);
        await using var check = await NewContextAsync();
        Assert.Equal(1, await check.CharacterPicks.CountAsync(p => p.CharacterSlug == "nimue"));
    }

    [Fact]
    public async Task The_game_cannot_start_until_every_player_has_two_heroes()
    {
        await using var db = await NewContextAsync();
        var svc = new GameService(db);
        var a = await AddUserAsync(db, "alice");
        var b = await AddUserAsync(db, "bob");
        await svc.JoinAsync(a); await svc.JoinAsync(b);
        await svc.PickAsync(a, "arthur"); await svc.PickAsync(a, "gawain");
        await svc.PickAsync(b, "isolde");

        await Assert.ThrowsAsync<GameRuleException>(() => svc.StartAsync(a));
        Assert.False((await svc.GetStateAsync(a)).CanStart);

        await svc.PickAsync(b, "enid");
        Assert.True((await svc.GetStateAsync(a)).CanStart);
    }

    [Fact]
    public async Task Starting_deals_each_player_five_different_cards_and_locks_the_lobby()
    {
        await using var db = await NewContextAsync();
        var svc = new GameService(db);
        var a = await AddUserAsync(db, "alice");
        var b = await AddUserAsync(db, "bob");
        await svc.JoinAsync(a); await svc.JoinAsync(b);
        foreach (var (user, heroes) in new[] { (a, new[] { "arthur", "gawain" }), (b, new[] { "isolde", "enid" }) })
            foreach (var hero in heroes) await svc.PickAsync(user, hero);

        Assert.Empty(await svc.GetHandAsync(a)); // nothing before the game starts
        await svc.StartAsync(b);

        foreach (var user in new[] { a, b })
        {
            var hand = await svc.GetHandAsync(user);
            Assert.Equal(5, hand.Count);
            Assert.Equal(5, hand.Select(c => c.Slug).Distinct().Count());
            Assert.DoesNotContain(hand, c => c.Variant == CardVariant.Wound);
        }
        Assert.Equal("started", (await svc.GetStateAsync(a)).Status);
        await Assert.ThrowsAsync<GameRuleException>(() => svc.UnpickAsync(a, "arthur"));
        await Assert.ThrowsAsync<GameRuleException>(() => svc.StartAsync(a));
    }

    [Fact]
    public async Task The_hand_stays_the_same_between_requests()
    {
        await using var db = await NewContextAsync();
        var svc = new GameService(db);
        var a = await AddUserAsync(db, "alice");
        await svc.JoinAsync(a);
        await svc.PickAsync(a, "arthur"); await svc.PickAsync(a, "merlin");
        await svc.StartAsync(a);

        var first = (await svc.GetHandAsync(a)).Select(c => c.Slug);
        await using var db2 = await NewContextAsync();
        var second = (await new GameService(db2).GetHandAsync(a)).Select(c => c.Slug);
        Assert.Equal(first, second);
    }

    [Fact]
    public async Task Ending_the_game_opens_a_fresh_lobby()
    {
        await using var db = await NewContextAsync();
        var svc = new GameService(db);
        var a = await AddUserAsync(db, "alice");
        await svc.JoinAsync(a);
        await svc.PickAsync(a, "arthur"); await svc.PickAsync(a, "merlin");
        await svc.StartAsync(a);
        var oldId = (await svc.GetStateAsync(a)).Id;

        await svc.EndAsync(a);
        db.ChangeTracker.Clear();
        var fresh = await svc.GetStateAsync(a);

        Assert.NotEqual(oldId, fresh.Id);
        Assert.Equal("lobby", fresh.Status);
        Assert.False(fresh.Joined);
        Assert.All(fresh.Characters, c => Assert.Null(c.TakenBy));
    }

    [Fact]
    public async Task Leaving_the_lobby_releases_your_heroes()
    {
        await using var db = await NewContextAsync();
        var svc = new GameService(db);
        var a = await AddUserAsync(db, "alice");
        await svc.JoinAsync(a);
        await svc.PickAsync(a, "arthur");

        await svc.LeaveAsync(a);
        db.ChangeTracker.Clear();

        var state = await svc.GetStateAsync(a);
        Assert.Empty(state.Players);
        Assert.Null(state.Characters.Single(c => c.Slug == "arthur").TakenBy);
    }
}

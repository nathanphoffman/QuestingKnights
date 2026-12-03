using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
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
        await using var command = new NpgsqlCommand($"create database {name}", admin);
        await command.ExecuteNonQueryAsync();

        return new NpgsqlConnectionStringBuilder(_container.GetConnectionString()) { Database = name }.ConnectionString;
    }
}

public class GameServiceTests(PostgresFixture postgres) : IClassFixture<PostgresFixture>
{
    private string? _connection;

    private async Task<AppDbContext> NewContextAsync()
    {
        _connection ??= await postgres.NewDatabaseAsync();
        var database = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(_connection).Options);
        await database.Database.MigrateAsync();
        await DbSeeder.SeedAsync(database);

        return database;
    }

    private static async Task<string> AddUserAsync(AppDbContext database, string name)
    {
        var user = new AppUser { Id = Guid.NewGuid().ToString(), UserName = name, NormalizedUserName = name.ToUpperInvariant() };
        database.Users.Add(user);
        await database.SaveChangesAsync();

        return user.Id;
    }

    [Fact]
    public async Task A_player_can_choose_two_heroes_but_not_a_third()
    {
        await using var database = await NewContextAsync();
        var service = new GameService(database);
        var myUser = await AddUserAsync(database, "lancelot");

        await service.JoinAsync(myUser);
        await service.PickAsync(myUser, "arthur");
        await service.PickAsync(myUser, "merlin");
        var error = await Assert.ThrowsAsync<GameRuleException>(() => service.PickAsync(myUser, "isolde"));

        Assert.Contains("2 heroes", error.Message);
        var state = await service.GetStateAsync(myUser);
        Assert.Equal(["arthur", "merlin"], state.Players.Single().Heroes);
        Assert.True(state.CanStart);
    }

    [Fact]
    public async Task A_hero_chosen_by_one_player_is_locked_for_the_others_until_put_back()
    {
        await using var database = await NewContextAsync();
        var service = new GameService(database);
        var alice = await AddUserAsync(database, "alice");
        var bob = await AddUserAsync(database, "bob");
        await service.JoinAsync(alice);
        await service.JoinAsync(bob);
        await service.PickAsync(alice, "tristan");

        var error = await Assert.ThrowsAsync<GameRuleException>(() => service.PickAsync(bob, "tristan"));
        Assert.Contains("alice", error.Message);
        Assert.Equal(alice, (await service.GetStateAsync(bob)).Characters.Single(hero => hero.Slug == "tristan").TakenBy);

        await service.UnpickAsync(alice, "tristan");
        await service.PickAsync(bob, "tristan"); // free again
        Assert.Equal(bob, (await service.GetStateAsync(alice)).Characters.Single(hero => hero.Slug == "tristan").TakenBy);
    }

    [Fact]
    public async Task Two_players_grabbing_the_same_hero_at_once_cannot_both_get_it()
    {
        var connection = await postgres.NewDatabaseAsync();
        _connection = connection;
        await using var setup = await NewContextAsync();
        var alice = await AddUserAsync(setup, "alice");
        var bob = await AddUserAsync(setup, "bob");
        var service = new GameService(setup);
        await service.JoinAsync(alice);
        await service.JoinAsync(bob);

        async Task<bool> TryPick(string user)
        {
            await using var database = await NewContextAsync();

            try { await new GameService(database).PickAsync(user, "nimue"); return true; }
            catch (GameRuleException) { return false; }
        }

        var results = await Task.WhenAll(TryPick(alice), TryPick(bob));

        Assert.Single(results, ok => ok);
        await using var check = await NewContextAsync();
        Assert.Equal(1, await check.CharacterPicks.CountAsync(pick => pick.CharacterSlug == "nimue"));
    }

    [Fact]
    public async Task The_game_cannot_start_until_every_player_has_two_heroes()
    {
        await using var database = await NewContextAsync();
        var service = new GameService(database);
        var alice = await AddUserAsync(database, "alice");
        var bob = await AddUserAsync(database, "bob");
        await service.JoinAsync(alice); await service.JoinAsync(bob);
        await service.PickAsync(alice, "arthur"); await service.PickAsync(alice, "gawain");
        await service.PickAsync(bob, "isolde");

        await Assert.ThrowsAsync<GameRuleException>(() => service.StartAsync(alice));
        Assert.False((await service.GetStateAsync(alice)).CanStart);

        await service.PickAsync(bob, "enid");
        Assert.True((await service.GetStateAsync(alice)).CanStart);
    }

    [Fact]
    public async Task Starting_deals_each_player_five_different_cards_and_locks_the_lobby()
    {
        await using var database = await NewContextAsync();
        var service = new GameService(database);
        var alice = await AddUserAsync(database, "alice");
        var bob = await AddUserAsync(database, "bob");
        await service.JoinAsync(alice); await service.JoinAsync(bob);

        foreach (var (user, heroes) in new[] { (alice, new[] { "arthur", "gawain" }), (bob, new[] { "isolde", "enid" }) })

            foreach (var hero in heroes) await service.PickAsync(user, hero);

        Assert.Empty(await service.GetHandAsync(alice)); // nothing before the game starts
        await service.StartAsync(bob);

        foreach (var user in new[] { alice, bob })
        {
            var hand = await service.GetHandAsync(user);
            Assert.Equal(5, hand.Count);
            Assert.Equal(5, hand.Select(card => card.Slug).Distinct().Count());
            Assert.DoesNotContain(hand, card => card.Variant == CardVariant.Wound);
        }

        Assert.Equal("started", (await service.GetStateAsync(alice)).Status);
        await Assert.ThrowsAsync<GameRuleException>(() => service.UnpickAsync(alice, "arthur"));
        await Assert.ThrowsAsync<GameRuleException>(() => service.StartAsync(alice));
    }

    [Fact]
    public async Task The_hand_stays_the_same_between_requests()
    {
        await using var database = await NewContextAsync();
        var service = new GameService(database);
        var alice = await AddUserAsync(database, "alice");
        await service.JoinAsync(alice);
        await service.PickAsync(alice, "arthur"); await service.PickAsync(alice, "merlin");
        await service.StartAsync(alice);

        var first = (await service.GetHandAsync(alice)).Select(card => card.Slug);
        await using var otherDatabase = await NewContextAsync();
        var second = (await new GameService(otherDatabase).GetHandAsync(alice)).Select(card => card.Slug);
        Assert.Equal(first, second);
    }

    [Fact]
    public async Task Ending_the_game_opens_a_fresh_lobby()
    {
        await using var database = await NewContextAsync();
        var service = new GameService(database);
        var alice = await AddUserAsync(database, "alice");
        await service.JoinAsync(alice);
        await service.PickAsync(alice, "arthur"); await service.PickAsync(alice, "merlin");
        await service.StartAsync(alice);
        var oldId = (await service.GetStateAsync(alice)).Id;

        await service.EndAsync(alice);
        database.ChangeTracker.Clear();
        var fresh = await service.GetStateAsync(alice);

        Assert.NotEqual(oldId, fresh.Id);
        Assert.Equal("lobby", fresh.Status);
        Assert.False(fresh.Joined);
        Assert.All(fresh.Characters, hero => Assert.Null(hero.TakenBy));
    }

    [Fact]
    public async Task Leaving_the_lobby_releases_your_heroes()
    {
        await using var database = await NewContextAsync();
        var service = new GameService(database);
        var alice = await AddUserAsync(database, "alice");
        await service.JoinAsync(alice);
        await service.PickAsync(alice, "arthur");

        await service.LeaveAsync(alice);
        database.ChangeTracker.Clear();

        var state = await service.GetStateAsync(alice);
        Assert.Empty(state.Players);
        Assert.Null(state.Characters.Single(hero => hero.Slug == "arthur").TakenBy);
    }

    /// <summary>Starts a one-player game. By default the deck is cut down to 7 cards (5 in hand, 2 to draw) so the draw tests stay small.</summary>
    private async Task<(GameService Svc, string User)> StartedGameAsync(bool smallDeck = true)
    {
        var database = await NewContextAsync();
        var service = new GameService(database);
        var alice = await AddUserAsync(database, "dealer" + Guid.NewGuid().ToString("N")[..6]);
        await service.JoinAsync(alice);
        await service.PickAsync(alice, "arthur");
        await service.PickAsync(alice, "merlin");
        await service.StartAsync(alice);

        if (smallDeck)
        {
            var player = await database.GamePlayers.SingleAsync(gamePlayer => gamePlayer.UserId == alice);
            var seven = new[] { "forest-road", "swift-blade", "shield-of-cornwall", "royal-bidding", "healing-draught", "hunters-stride", "bane-of-morholt" };
            player.HandCardSlugs = seven.Take(5).ToList();
            player.DrawPileSlugs = seven.Skip(5).ToList();
            await database.SaveChangesAsync();
        }

        return (service, alice);
    }

    [Fact]
    public async Task Starting_shuffles_the_deck_with_five_in_hand_and_the_rest_to_draw()
    {
        var (service, alice) = await StartedGameAsync(smallDeck: false);
        var poolSize = await (await NewContextAsync()).ActionCards.CountAsync(card => card.Variant != CardVariant.Wound && card.Variant != CardVariant.Artifact);

        var state = await service.GetHandStateAsync(alice);

        Assert.Equal(5, state.Cards.Count);
        Assert.Equal(poolSize - 5, state.DrawCount); // every card but the Wound is in the deck
        Assert.Empty(state.Discard);
    }

    [Fact]
    public async Task Spending_cards_discards_them_and_draws_back_up_to_five()
    {
        var (service, alice) = await StartedGameAsync();
        var before = await service.GetHandStateAsync(alice);
        var spent = before.Cards.Take(2).Select(card => card.Slug).ToList();

        await service.SpendAsync(alice, spent);
        var after = await service.GetHandStateAsync(alice);

        Assert.Equal(5, after.Cards.Count);
        Assert.Equal(0, after.DrawCount); // both waiting cards were drawn
        Assert.Equal(spent, after.Discard.Select(card => card.Slug));
        Assert.All(spent, slug => Assert.DoesNotContain(slug, after.Cards.Select(card => card.Slug)));
    }

    [Fact]
    public async Task The_deck_does_not_reshuffle_so_the_hand_shrinks_when_it_runs_out()
    {
        var (service, alice) = await StartedGameAsync();
        await service.SpendAsync(alice, (await service.GetHandStateAsync(alice)).Cards.Take(2).Select(card => card.Slug).ToList()); // draws the last 2
        var hand = await service.GetHandStateAsync(alice);

        await service.SpendAsync(alice, hand.Cards.Take(3).Select(card => card.Slug).ToList());
        var after = await service.GetHandStateAsync(alice);

        Assert.Equal(2, after.Cards.Count);
        Assert.Equal(0, after.DrawCount);
        Assert.Equal(5, after.Discard.Count);
    }

    [Fact]
    public async Task A_hand_already_at_five_or_more_does_not_draw()
    {
        var database = await NewContextAsync();
        var service = new GameService(database);
        var alice = await AddUserAsync(database, "big" + Guid.NewGuid().ToString("N")[..6]);
        await service.JoinAsync(alice);
        await service.PickAsync(alice, "arthur");
        await service.PickAsync(alice, "merlin");
        await service.StartAsync(alice);
        var player = await database.GamePlayers.SingleAsync(gamePlayer => gamePlayer.UserId == alice);

        // A bigger hand, as a future Recover draw could leave: 6 in hand, 1 left to draw.
        var everyCard = (await database.ActionCards.Where(card => card.Variant != CardVariant.Wound && card.Variant != CardVariant.Artifact).Select(card => card.Slug).ToListAsync());
        player.HandCardSlugs = everyCard.Take(6).ToList();
        player.DrawPileSlugs = everyCard.Skip(6).ToList();
        await database.SaveChangesAsync();

        await service.SpendAsync(alice, [everyCard[0]]);
        var state = await service.GetHandStateAsync(alice);

        Assert.Equal(5, state.Cards.Count); // 6 - 1, no draw because it is already 5
        Assert.Equal(everyCard.Count - 6, state.DrawCount); // the draw pile is untouched
    }

    [Fact]
    public async Task Only_cards_in_your_hand_can_be_spent_once_each()
    {
        var (service, alice) = await StartedGameAsync();
        var hand = (await service.GetHandStateAsync(alice)).Cards.Select(card => card.Slug).ToList();

        await Assert.ThrowsAsync<GameRuleException>(() => service.SpendAsync(alice, ["not-a-card"]));
        await Assert.ThrowsAsync<GameRuleException>(() => service.SpendAsync(alice, [hand[0], hand[0]]));
        await Assert.ThrowsAsync<GameRuleException>(() => service.SpendAsync(alice, []));
    }

    [Fact]
    public async Task Spent_cards_stay_discarded_across_requests()
    {
        var (service, alice) = await StartedGameAsync();
        var spent = (await service.GetHandStateAsync(alice)).Cards.Take(1).Select(card => card.Slug).ToList();
        await service.SpendAsync(alice, spent);

        var again = await service.GetHandStateAsync(alice);

        Assert.Equal(spent, again.Discard.Select(card => card.Slug));
    }

    // ---- Moving: Move -> Action -> automatic redraw ----

    // Tile 1: plains primary (celyddon, costs 1)   Tile 2: hills town (costs 2)
    // Tile 3: hills secondary (camlann, costs 1)   Tile 4: hills citizens fight (costs 3)
    private static readonly string[] TestBoard = ["plains:primary", "hills:town", "hills:secondary", "hills:citizens"];
    private static readonly string[] TestTokens = ["avalon", "camlann", "albion", "camelot"];

    /// <summary>A started game with a known board and tokens, and the given players holding the given hands.</summary>
    private async Task<(GameService Svc, AppDbContext Db, string[] Users)> RiggedGameAsync(params string[][] hands)
    {
        var database = await NewContextAsync();
        var service = new GameService(database);
        var heroes = new[] { "arthur", "merlin", "lancelot", "gawain", "isolde", "tristan", "nimue", "elaine", "enid", "lynette" };
        var users = new List<string>();

        for (var index = 0; index < hands.Length; index++)
        {
            var user = await AddUserAsync(database, $"knight{index}{Guid.NewGuid().ToString("N")[..5]}");
            await service.JoinAsync(user);
            await service.PickAsync(user, heroes[index * 2]);
            await service.PickAsync(user, heroes[index * 2 + 1]);
            users.Add(user);
        }

        await service.StartAsync(users[0]);

        var game = await database.Games.SingleAsync(activeGame => activeGame.IsActive == true);
        game.BoardBiomes = [.. TestBoard];
        game.BoardTokens = [.. TestTokens];
        var players = await database.GamePlayers.OrderBy(gamePlayer => gamePlayer.JoinedUtc).ThenBy(gamePlayer => gamePlayer.Id).ToListAsync();
        var everyCard = new[] { "forest-road", "swift-blade", "shield-of-cornwall", "royal-bidding", "healing-draught", "hunters-stride", "bane-of-morholt" };

        for (var index = 0; index < hands.Length; index++)
        {
            players[index].HandCardSlugs = [.. hands[index]];
            players[index].DrawPileSlugs = everyCard.Except(hands[index]).ToList();
            players[index].DiscardSlugs = [];
            players[index].Loot = new int[5];
        }

        await database.SaveChangesAsync();

        return (service, database, [.. users]);
    }

    private static readonly string[] FiveCards = ["forest-road", "swift-blade", "shield-of-cornwall", "royal-bidding", "healing-draught"];

    /// <summary>A whole turn: the move, then ending it with nothing extra to discard.</summary>
    private static async Task TurnAsync(GameService service, string user, string hero, int tile, params string[] cards)
    {
        await service.MoveAsync(user, hero, tile, cards);
        await service.RecoverAsync(user, [], "skip");
        await service.EndTurnAsync(user, []);
    }

    private static PlayerState Me(GameState state, string user) => state.Players.Single(gamePlayer => gamePlayer.UserId == user);

    [Fact]
    public async Task Moving_moves_the_knight_pays_with_the_cards_and_collects_the_tile_and_the_token()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards);

        // Tile 1 skips nothing, so it is just its cost of 1: forest-road is Move 2.
        var gained = await service.MoveAsync(users[0], "arthur", 1, ["forest-road"]);
        var state = await service.GetStateAsync(users[0]);

        Assert.Equal(["celyddon", "avalon"], gained); // the tile's own resource, then the random token
        Assert.Equal(1, Me(state, users[0]).Positions["arthur"]);
        Assert.Equal(0, Me(state, users[0]).Positions["merlin"]);
        Assert.Equal(1, Me(state, users[0]).Resources["celyddon"]);
        Assert.Equal(1, Me(state, users[0]).Resources["avalon"]);
        Assert.Null(state.Board[0].Token); // taken
        Assert.Equal("camlann", state.Board[1].Token); // the others are still there
    }

    [Fact]
    public async Task The_cards_played_are_discarded_at_once_and_the_hand_is_drawn_back_up_when_the_turn_ends()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards);

        await service.MoveAsync(users[0], "arthur", 1, ["forest-road"]);
        var midTurn = await service.GetHandStateAsync(users[0]);
        await service.RecoverAsync(users[0], [], "skip");
        await service.EndTurnAsync(users[0], []);
        var after = await service.GetHandStateAsync(users[0]);

        Assert.Equal(["forest-road"], midTurn.Discard.Select(card => card.Slug));
        Assert.Equal(4, midTurn.Cards.Count); // no redraw yet: recover and discard come first
        Assert.Equal(5, after.Cards.Count);
        Assert.Equal(1, after.DrawCount); // 2 were waiting, 1 was drawn
    }

    [Fact]
    public async Task A_move_costs_one_for_every_space_skipped_plus_the_tile_cost()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards);

        // Tile 2 is 1 space skipped + cost 2 = 3 Move. forest-road alone is only 2.
        await Assert.ThrowsAsync<GameRuleException>(() => service.MoveAsync(users[0], "arthur", 2, ["forest-road"]));

        // Add shield-of-cornwall played sideways: 2 + 1 = 3.
        await service.MoveAsync(users[0], "arthur", 2, ["forest-road", "shield-of-cornwall"]);

        Assert.Equal(2, Me(await service.GetStateAsync(users[0]), users[0]).Positions["arthur"]);
    }

    [Fact]
    public async Task A_paid_move_onto_a_fight_tile_starts_a_fight_that_is_blocked_then_attacked()
    {
        var (service, database, users) = await RiggedGameAsync(FiveCards);
        var game = await service.GetOrCreateCurrentAsync();
        game.BoardBiomes = ["road:citizens", .. game.BoardBiomes.Skip(1)];
        await database.SaveChangesAsync();

        await service.MoveAsync(users[0], "arthur", 1, ["forest-road"]);
        var fighting = await service.GetStateAsync(users[0]);
        Assert.Equal("block", fighting.Turn!.Phase);
        Assert.Equal(MonsterDeck.Citizens, fighting.Fight!.Deck);

        await service.BlockAsync(users[0], []); // nothing blocked
        Assert.Contains(await service.GetHandAsync(users[0]), card => card.Slug == ActionCard.WoundSlug);

        await service.AttackAsync(users[0], []); // flee
        var after = await service.GetStateAsync(users[0]);
        Assert.Equal("recover", after.Turn!.Phase);
        Assert.Null(after.Fight);
        Assert.True(Me(after, users[0]).Renown < 0);
    }

    [Fact]
    public async Task A_town_gives_a_free_recover_before_the_recover_phase()
    {
        var (service, database, users) = await RiggedGameAsync(FiveCards);
        var game = await service.GetOrCreateCurrentAsync();
        game.EventDeck = [];
        game.BoardBiomes = ["road:town", .. game.BoardBiomes.Skip(1)];
        await database.SaveChangesAsync();

        await service.MoveAsync(users[0], "arthur", 1, ["forest-road"]);
        await service.TownRecoverAsync(users[0], "draw");

        Assert.Equal(6, (await service.GetHandAsync(users[0])).Count);
        Assert.Equal("recover", (await service.GetStateAsync(users[0])).Turn!.Phase);
    }

    [Fact]
    public async Task A_companion_is_hired_with_command_and_used_once()
    {
        var (service, database, users) = await RiggedGameAsync(FiveCards);
        var game = await service.GetOrCreateCurrentAsync();
        game.EventDeck = [];
        game.BoardBiomes = ["road:village", .. game.BoardBiomes.Skip(1)];
        game.CompanionDeck = ["forester"];
        await database.SaveChangesAsync();

        await service.MoveAsync(users[0], "arthur", 1, ["forest-road"]);
        await service.HireAsync(users[0], ["forester"], ["royal-bidding"]);
        await service.RecoverAsync(users[0], [], "skip");
        await service.EndTurnAsync(users[0], []);
        Assert.True((await service.GetHandStateAsync(users[0])).Companions!.Single().Ready);

        await service.MoveAsync(users[0], "merlin", 2, ["forester"]);

        Assert.False((await service.GetHandStateAsync(users[0])).Companions!.Single().Ready);
    }

    [Fact]
    public async Task Beating_both_witch_tower_monsters_wins_an_artifact()
    {
        var (service, database, users) = await RiggedGameAsync(["forest-road", "bane-of-morholt", "excalibur", "pridwen", "llamrei"]);
        var game = await service.GetOrCreateCurrentAsync();
        game.BoardBiomes = ["road:witch-tower", .. game.BoardBiomes.Skip(1)];
        var player = game.Players.Single(found => found.UserId == users[0]);
        player.HandCardSlugs = [.. player.HandCardSlugs, "carnwennan"];
        await database.SaveChangesAsync();

        await service.MoveAsync(users[0], "arthur", 1, ["forest-road"]);
        await service.BlockAsync(users[0], []);
        await service.AttackAsync(users[0], ["excalibur"]);
        Assert.Equal("block", (await service.GetStateAsync(users[0])).Turn!.Phase); // the second monster
        await service.BlockAsync(users[0], []);
        var drawPileBefore = (await service.GetHandStateAsync(users[0])).DrawCount;
        await service.AttackAsync(users[0], ["bane-of-morholt", "carnwennan", "pridwen", "llamrei"]);

        Assert.Equal(drawPileBefore + 1, (await service.GetHandStateAsync(users[0])).DrawCount);
    }

    [Fact]
    public async Task An_event_comes_before_the_town_and_giving_in_takes_the_penalty()
    {
        var (service, database, users) = await RiggedGameAsync(FiveCards);
        var game = await service.GetOrCreateCurrentAsync();
        game.EventDeck = ["goose-thief"];
        game.BoardBiomes = ["road:town", .. game.BoardBiomes.Skip(1)];
        await database.SaveChangesAsync();

        await service.MoveAsync(users[0], "arthur", 1, ["forest-road"]);
        Assert.Equal("event", (await service.GetStateAsync(users[0])).Turn!.Phase);
        await service.AnswerEventAsync(users[0], ActionType.Command, []);

        var after = await service.GetStateAsync(users[0]);
        Assert.Equal("town", after.Turn!.Phase);
        Assert.Equal(-1, Me(after, users[0]).Renown);
    }

    [Fact]
    public async Task A_database_with_a_game_in_it_can_be_upgraded()
    {
        var connection = await postgres.NewDatabaseAsync();
        await using var database = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(connection).Options);
        await database.GetService<IMigrator>().MigrateAsync("AddCombat");
        await database.Database.ExecuteSqlRawAsync("""
            insert into "Games" ("Id", "Status", "CreatedUtc", "RouteBiomes", "TurnPhase", "Scars")
            values (gen_random_uuid(), 'Lobby', now(), array[]::text[], 'Move', 0)
            """);

        await database.Database.MigrateAsync();
    }

    [Fact]
    public void Each_element_is_multiplied_then_added()
    {
        static ActionCard Attack(int value, ElementType element) => new() { Effects = [new() { Type = ActionType.Attack, Value = value, Element = element }] };
        List<StatModifier> mods = [new() { Type = ElementType.Ice, Value = 2 }, new() { Type = ElementType.Fire, Value = -2 }];

        Assert.Equal(13, FightRules.Total([Attack(2, ElementType.Ice), Attack(8, ElementType.Physical), Attack(3, ElementType.Fire)], ActionType.Attack, mods));
    }

    [Fact]
    public async Task A_knight_only_moves_forward_and_only_one_of_my_knights_can_be_moved()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards);
        await service.MoveAsync(users[0], "arthur", 1, ["forest-road"]);

        await Assert.ThrowsAsync<GameRuleException>(() => service.MoveAsync(users[0], "arthur", 1, ["swift-blade", "shield-of-cornwall"]));
        await Assert.ThrowsAsync<GameRuleException>(() => service.MoveAsync(users[0], "lancelot", 1, ["swift-blade", "shield-of-cornwall"]));
        await Assert.ThrowsAsync<GameRuleException>(() => service.MoveAsync(users[0], "merlin", 9, ["swift-blade", "shield-of-cornwall"]));
    }

    [Fact]
    public async Task The_cards_played_must_be_in_the_hand_once_each()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards);

        await Assert.ThrowsAsync<GameRuleException>(() => service.MoveAsync(users[0], "arthur", 1, ["hunters-stride"])); // in the deck, not the hand
        await Assert.ThrowsAsync<GameRuleException>(() => service.MoveAsync(users[0], "arthur", 1, ["forest-road", "forest-road"]));
    }

    [Fact]
    public async Task Landing_on_a_site_gives_only_the_token()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards);

        var gained = await service.MoveAsync(users[0], "arthur", 2, ["forest-road", "shield-of-cornwall", "swift-blade"]);

        Assert.Equal(["camlann"], gained);
    }

    [Fact]
    public async Task Landing_on_a_secondary_resource_gives_the_biomes_secondary_loot()
    {
        var (service, _, users) = await RiggedGameAsync(["forest-road", "hunters-stride", "swift-blade", "royal-bidding", "healing-draught"]);

        // Tile 3 is 3 spaces + cost 1 = 4: forest-road (2) + hunters-stride (2).
        var gained = await service.MoveAsync(users[0], "arthur", 3, ["forest-road", "hunters-stride"]);

        Assert.Equal(["camlann", "albion"], gained); // hills' secondary is camlann; the token was albion
    }

    [Fact]
    public async Task Each_knight_collects_the_tiles_own_resource_and_the_token_on_the_tile_it_lands_on()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards, FiveCards);

        var first = await service.MoveAsync(users[0], "arthur", 1, ["forest-road"]);
        await service.RecoverAsync(users[0], [], "skip");
        await service.EndTurnAsync(users[0], []);

        // Tile 1 is taken by arthur's knight now, so lancelot goes to tile 3 (hills secondary, camlann) for 3 spaces + 1 = 4.
        var second = await service.MoveAsync(users[1], "lancelot", 3, ["forest-road", "swift-blade", "shield-of-cornwall"]);

        Assert.Equal(["celyddon", "avalon"], first);
        Assert.Equal(["camlann", "albion"], second); // its own resource and its own token
    }

    [Fact]
    public async Task Everyone_sees_where_every_knight_is_and_what_they_carry()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards, FiveCards);
        await TurnAsync(service, users[0], "arthur", 1, "forest-road"); // arthur is first to move
        await TurnAsync(service, users[1], "lancelot", 3, "forest-road", "swift-blade", "shield-of-cornwall");

        var seenByFirst = await service.GetStateAsync(users[0]);

        Assert.Equal(3, Me(seenByFirst, users[1]).Positions["lancelot"]);
        Assert.Equal(1, Me(seenByFirst, users[1]).Resources["camlann"]);
    }

    [Fact]
    public async Task A_player_carries_at_most_five_loot_and_the_rest_is_lost()
    {
        var (service, database, users) = await RiggedGameAsync(FiveCards);
        var player = await database.GamePlayers.SingleAsync();
        player.Loot = [2, 2, 0, 0, 0]; // 4 carried
        await database.SaveChangesAsync();

        var gained = await service.MoveAsync(users[0], "arthur", 1, ["forest-road"]); // would give celyddon and avalon

        Assert.Equal(["celyddon"], gained); // only one fits
        var state = await service.GetStateAsync(users[0]);
        Assert.Equal(5, Me(state, users[0]).Resources.Values.Sum());
        Assert.Null(state.Board[0].Token); // the token is still taken
    }

    [Fact]
    public async Task Only_players_in_a_running_game_can_move()
    {
        var database = await NewContextAsync();
        var service = new GameService(database);
        var stranger = await AddUserAsync(database, "stranger");

        await Assert.ThrowsAsync<GameRuleException>(() => service.MoveAsync(stranger, "arthur", 1, ["forest-road"]));
    }

    // ---- Turn order: the knight furthest back always moves next ----

    [Fact]
    public async Task At_the_start_turns_go_in_seat_order_each_players_first_knight_then_each_players_second()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards, FiveCards);
        var order = new List<(string User, string Hero)>();

        async Task Step(string user, string hero, int tile, params string[] cards)
        {
            var turn = (await service.GetStateAsync(user)).Turn!;
            order.Add((turn.UserId, turn.Hero));
            await TurnAsync(service, user, hero, tile, cards);
        }

        await Step(users[0], "arthur", 1, "forest-road");
        await Step(users[1], "lancelot", 3, "forest-road", "swift-blade", "shield-of-cornwall");

        // The first knights are out on the board; the second knights are still at the start.
        var next = (await service.GetStateAsync(users[0])).Turn!;

        Assert.Equal([(users[0], "arthur"), (users[1], "lancelot")], order);
        Assert.Equal((users[0], "merlin"), (next.UserId, next.Hero));
    }

    [Fact]
    public async Task Only_the_knight_furthest_back_can_move()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards, FiveCards);

        // Arthur is first. Merlin (same player) and lancelot (other player) have to wait.
        await Assert.ThrowsAsync<GameRuleException>(() => service.MoveAsync(users[0], "merlin", 1, ["forest-road"]));
        await Assert.ThrowsAsync<GameRuleException>(() => service.MoveAsync(users[1], "lancelot", 1, ["forest-road"]));
        await service.MoveAsync(users[0], "arthur", 1, ["forest-road"]);

        // Now arthur is ahead, so he cannot go again; lancelot is next.
        await Assert.ThrowsAsync<GameRuleException>(() => service.MoveAsync(users[0], "arthur", 2, ["forest-road", "swift-blade", "shield-of-cornwall"]));
    }

    [Fact]
    public async Task The_turn_stays_with_the_knight_that_moved_until_the_turn_ends_then_passes_to_whoever_is_furthest_back()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards, FiveCards);
        await service.MoveAsync(users[0], "arthur", 1, ["forest-road"]);

        var turnAfterMove = (await service.GetStateAsync(users[1])).Turn!;
        Assert.Equal((users[0], "arthur", "recover"), (turnAfterMove.UserId, turnAfterMove.Hero, turnAfterMove.Phase));

        await service.RecoverAsync(users[0], [], "skip");
        await service.EndTurnAsync(users[0], []);
        var after = (await service.GetStateAsync(users[1])).Turn!;
        Assert.Equal((users[1], "lancelot", "move"), (after.UserId, after.Hero, after.Phase));
    }

    [Fact]
    public async Task Knights_cannot_share_a_tile_so_a_tile_with_a_knight_on_it_is_blocked()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards, FiveCards);
        await TurnAsync(service, users[0], "arthur", 1, "forest-road");

        // Lancelot cannot land on tile 1, whether he pays or wanders.
        await Assert.ThrowsAsync<GameRuleException>(() => service.MoveAsync(users[1], "lancelot", 1, ["swift-blade", "shield-of-cornwall"]));
        await Assert.ThrowsAsync<GameRuleException>(() => service.MoveAsync(users[1], "lancelot", 1, []));
    }

    [Fact]
    public async Task Nobody_has_a_turn_before_the_game_starts()
    {
        var database = await NewContextAsync();
        var service = new GameService(database);
        var alice = await AddUserAsync(database, "early");
        await service.JoinAsync(alice);

        Assert.Null((await service.GetStateAsync(alice)).Turn);
    }

    // ---- Wandering: no cards, any open tile ahead, the token only ----

    [Fact]
    public async Task Wandering_with_no_cards_goes_to_any_open_tile_and_only_takes_the_token()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards);

        // Tile 4 would cost 4 spaces + 5 to pay for, but a wander costs nothing.
        var gained = await service.MoveAsync(users[0], "arthur", 4, []);
        var state = await service.GetStateAsync(users[0]);
        var hand = await service.GetHandStateAsync(users[0]);

        Assert.Equal(["camelot"], gained); // the token on tile 4
        Assert.Equal(4, Me(state, users[0]).Positions["arthur"]);
        Assert.Null(state.Board[3].Token);
        Assert.Equal(5, hand.Cards.Count); // no cards were spent
        Assert.Empty(hand.Discard);
    }

    [Fact]
    public async Task Wandering_onto_a_resource_tile_does_not_give_the_tiles_own_resource()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards);

        var gained = await service.MoveAsync(users[0], "arthur", 1, []); // tile 1 is a plains primary (celyddon) resource

        Assert.Equal(["avalon"], gained); // only the token
    }

    [Fact]
    public async Task A_wander_onto_a_tile_whose_token_is_already_taken_gets_nothing_but_still_takes_the_tile()
    {
        var (service, database, users) = await RiggedGameAsync(FiveCards);
        var game = await database.Games.SingleAsync();
        game.BoardTokens = ["avalon", "", "albion", "camelot"];
        await database.SaveChangesAsync();

        var gained = await service.MoveAsync(users[0], "arthur", 2, []);

        Assert.Empty(gained);
        Assert.Equal(2, Me(await service.GetStateAsync(users[0]), users[0]).Positions["arthur"]);
    }

    // ---- The end tile: free from anywhere, with a full reshuffle ----

    [Fact]
    public async Task The_end_tile_is_free_from_anywhere_and_reshuffles_everything_into_a_new_hand_of_five()
    {
        var (service, database, users) = await RiggedGameAsync(FiveCards);
        await TurnAsync(service, users[0], "arthur", 1, "forest-road"); // some cards are now in the discard pile
        var before = await service.GetHandStateAsync(users[0]);
        Assert.NotEmpty(before.Discard);

        // The end tile is tile 5 here (4 board tiles + 1). Merlin goes there for nothing, from the start.
        await service.MoveAsync(users[0], "merlin", 5, []);
        var after = await service.GetHandStateAsync(users[0]);

        Assert.Equal(5, after.Cards.Count);
        Assert.Empty(after.Discard); // everything was shuffled back into the deck
        Assert.Equal(2, after.DrawCount); // 7 cards in all: 5 in hand, 2 to draw
        Assert.Equal(5, Me(await service.GetStateAsync(users[0]), users[0]).Positions["merlin"]);
    }

    [Fact]
    public async Task Any_number_of_knights_can_be_on_the_end_tile_and_they_never_move_again()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards);
        await TurnAsync(service, users[0], "arthur", 5);
        await TurnAsync(service, users[0], "merlin", 5);

        var state = await service.GetStateAsync(users[0]);

        Assert.Equal(5, Me(state, users[0]).Positions["arthur"]);
        Assert.Equal(5, Me(state, users[0]).Positions["merlin"]);
        Assert.Null(state.Turn); // everyone has finished
    }

    [Fact]
    public async Task Knights_that_have_reached_the_end_are_skipped_when_working_out_whose_turn_it_is()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards, FiveCards);
        await TurnAsync(service, users[0], "arthur", 5); // arthur is done
        await TurnAsync(service, users[1], "lancelot", 1, "forest-road");

        var turn = (await service.GetStateAsync(users[0])).Turn!;

        Assert.Equal((users[0], "merlin"), (turn.UserId, turn.Hero)); // still at the start, so furthest back
        await Assert.ThrowsAsync<GameRuleException>(() => service.MoveAsync(users[0], "arthur", 5, []));
    }

    // ---- The end of a turn: Move -> Action -> Discard -> Redraw ----

    [Fact]
    public async Task After_moving_you_must_end_the_turn_before_anyone_can_move_again()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards, FiveCards);
        await service.MoveAsync(users[0], "arthur", 1, ["forest-road"]);

        await Assert.ThrowsAsync<GameRuleException>(() => service.MoveAsync(users[0], "merlin", 2, []));
        await Assert.ThrowsAsync<GameRuleException>(() => service.MoveAsync(users[1], "lancelot", 2, []));
    }

    [Fact]
    public async Task Ending_the_turn_discards_the_cards_you_pick_then_draws_as_many_as_the_deck_allows_up_to_five()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards);
        await service.MoveAsync(users[0], "arthur", 1, ["forest-road"]);
        var cards = (await service.GetHandStateAsync(users[0])).Cards.Select(card => card.Slug).ToList();

        await service.RecoverAsync(users[0], [], "skip");
        await service.EndTurnAsync(users[0], [cards[0], cards[1]]);
        var hand = await service.GetHandStateAsync(users[0]);

        // 5 in hand, 1 played and 2 more discarded leaves 2; the deck had only 2 left, so the hand is 4, not 5.
        Assert.Equal(4, hand.Cards.Count);
        Assert.Equal(["forest-road", cards[0], cards[1]], hand.Discard.Select(card => card.Slug));
        Assert.Equal(0, hand.DrawCount);
    }

    [Fact]
    public async Task You_can_end_the_turn_without_discarding_anything()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards);
        await service.MoveAsync(users[0], "arthur", 4, []); // a wander: no cards spent

        await service.RecoverAsync(users[0], [], "skip");
        await service.EndTurnAsync(users[0], []);

        Assert.Equal(5, (await service.GetHandStateAsync(users[0])).Cards.Count);
    }

    [Fact]
    public async Task You_cannot_end_a_turn_you_have_not_moved_in_or_someone_elses()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards, FiveCards);

        await Assert.ThrowsAsync<GameRuleException>(() => service.EndTurnAsync(users[0], [])); // no move yet
        await service.MoveAsync(users[0], "arthur", 1, ["forest-road"]);
        await Assert.ThrowsAsync<GameRuleException>(() => service.EndTurnAsync(users[1], [])); // not their turn
    }

    [Fact]
    public async Task Cards_discarded_at_the_end_of_a_turn_must_be_in_the_hand()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards);
        await service.MoveAsync(users[0], "arthur", 1, ["forest-road"]);

        await service.RecoverAsync(users[0], [], "skip");
        await Assert.ThrowsAsync<GameRuleException>(() => service.EndTurnAsync(users[0], ["forest-road"])); // already used this turn
    }

    // --- Recover ---

    private const string Wound = "wound";

    /// <summary>A rigged game where arthur has moved and the turn is in the Recover phase. The hand, deck and discard are set as given.</summary>
    private async Task<(GameService Svc, AppDbContext Db, string User)> RecoverPhaseAsync(string[] hand, string[] deck, string[] discard)
    {
        var (service, database, users) = await RiggedGameAsync(FiveCards);
        await service.MoveAsync(users[0], "arthur", 4, []); // a wander: nothing spent
        var player = await database.GamePlayers.SingleAsync(gamePlayer => gamePlayer.UserId == users[0]);
        player.HandCardSlugs = [.. hand];
        player.DrawPileSlugs = [.. deck];
        player.DiscardSlugs = [.. discard];
        await database.SaveChangesAsync();

        return (service, database, users[0]);
    }

    [Fact]
    public async Task A_move_leaves_the_turn_in_the_recover_phase()
    {
        var (service, _, users) = await RiggedGameAsync(FiveCards);
        await service.MoveAsync(users[0], "arthur", 4, []);

        Assert.Equal("recover", (await service.GetStateAsync(users[0])).Turn!.Phase);
    }

    [Fact]
    public async Task Recover_cards_can_draw_that_many_cards()
    {
        var (service, _, user) = await RecoverPhaseAsync(["healing-draught", "swift-blade"], ["forest-road", "lone-archer", "cornish-mail"], []);

        await service.RecoverAsync(user, ["healing-draught"], "draw"); // Recover 2
        var hand = await service.GetHandStateAsync(user);

        Assert.Equal(["swift-blade", "forest-road", "lone-archer"], hand.Cards.Select(card => card.Slug));
        Assert.Equal(1, hand.DrawCount);
        Assert.Equal(["healing-draught"], hand.Discard.Select(card => card.Slug));
        Assert.Equal("discard", (await service.GetStateAsync(user)).Turn!.Phase);
    }

    [Fact]
    public async Task Drawing_with_recover_stops_when_the_deck_runs_out()
    {
        var (service, _, user) = await RecoverPhaseAsync(["herbwifes-salve"], ["forest-road"], []);

        await service.RecoverAsync(user, ["herbwifes-salve"], "draw"); // Recover 3, one card left to draw

        Assert.Equal(["forest-road"], (await service.GetHandStateAsync(user)).Cards.Select(card => card.Slug));
    }

    [Fact]
    public async Task Recover_cards_can_remove_wounds_from_the_hand_first_then_the_discard_pile_into_the_scar_pile()
    {
        var (service, database, user) = await RecoverPhaseAsync(["herbwifes-salve", Wound, "swift-blade"], [], [Wound, Wound, "forest-road"]);

        await service.RecoverAsync(user, ["herbwifes-salve"], "wounds"); // Recover 3: 1 from the hand, 2 from the discard pile
        var hand = await service.GetHandStateAsync(user);

        Assert.Equal(["swift-blade"], hand.Cards.Select(card => card.Slug));
        Assert.Equal(["forest-road", "herbwifes-salve"], hand.Discard.Select(card => card.Slug));
        Assert.Equal(3, (await database.Games.AsNoTracking().SingleAsync(activeGame => activeGame.IsActive == true)).Scars);
    }

    [Fact]
    public async Task You_cannot_remove_wounds_when_there_are_none_in_the_hand_or_discard_pile()
    {
        var (service, _, user) = await RecoverPhaseAsync(["healing-draught"], [], ["forest-road"]);

        await Assert.ThrowsAsync<GameRuleException>(() => service.RecoverAsync(user, ["healing-draught"], "wounds"));
        Assert.Equal(["healing-draught"], (await service.GetHandStateAsync(user)).Cards.Select(card => card.Slug)); // nothing was spent
    }

    [Fact]
    public async Task Only_recover_cards_can_be_played_to_recover_and_at_least_one_is_needed()
    {
        var (service, _, user) = await RecoverPhaseAsync(["healing-draught", "swift-blade"], ["forest-road"], []);

        await Assert.ThrowsAsync<GameRuleException>(() => service.RecoverAsync(user, ["swift-blade"], "draw"));
        await Assert.ThrowsAsync<GameRuleException>(() => service.RecoverAsync(user, [], "draw"));
        await Assert.ThrowsAsync<GameRuleException>(() => service.RecoverAsync(user, ["healing-draught"], "dance"));
    }

    [Fact]
    public async Task Recovering_is_only_possible_once_after_the_move_and_skipping_needs_no_cards()
    {
        var (service, _, user) = await RecoverPhaseAsync(["healing-draught", "herbwifes-salve"], ["forest-road", "lone-archer", "cornish-mail"], []);

        await Assert.ThrowsAsync<GameRuleException>(() => service.RecoverAsync(user, ["healing-draught"], "skip"));
        await service.RecoverAsync(user, ["healing-draught"], "draw");
        await Assert.ThrowsAsync<GameRuleException>(() => service.RecoverAsync(user, ["herbwifes-salve"], "draw")); // already recovered this turn
    }
}

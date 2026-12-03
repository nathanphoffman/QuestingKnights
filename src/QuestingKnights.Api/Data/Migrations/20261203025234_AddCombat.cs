using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuestingKnights.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddCombat : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "Deck",
                table: "MonsterCards",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "FightMonster",
                table: "Games",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Renown",
                table: "GamePlayers",
                type: "integer",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Deck",
                table: "MonsterCards");

            migrationBuilder.DropColumn(
                name: "FightMonster",
                table: "Games");

            migrationBuilder.DropColumn(
                name: "Renown",
                table: "GamePlayers");
        }
    }
}

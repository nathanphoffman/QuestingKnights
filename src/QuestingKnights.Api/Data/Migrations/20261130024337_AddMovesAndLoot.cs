using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuestingKnights.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddMovesAndLoot : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<List<string>>(
                name: "BoardTokens",
                table: "Games",
                type: "text[]",
                nullable: false,
                defaultValueSql: "'{}'");

            migrationBuilder.AddColumn<int[]>(
                name: "Loot",
                table: "GamePlayers",
                type: "integer[]",
                nullable: false,
                defaultValueSql: "'{0,0,0,0,0}'");

            migrationBuilder.AddColumn<int>(
                name: "Position",
                table: "CharacterPicks",
                type: "integer",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "BoardTokens",
                table: "Games");

            migrationBuilder.DropColumn(
                name: "Loot",
                table: "GamePlayers");

            migrationBuilder.DropColumn(
                name: "Position",
                table: "CharacterPicks");
        }
    }
}

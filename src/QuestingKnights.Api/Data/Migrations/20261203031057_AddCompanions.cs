using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuestingKnights.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddCompanions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<List<string>>(
                name: "CompanionDeck",
                table: "Games",
                type: "text[]",
                nullable: false,
                defaultValueSql: "'{}'");

            migrationBuilder.AddColumn<List<string>>(
                name: "CompanionOffer",
                table: "Games",
                type: "text[]",
                nullable: false,
                defaultValueSql: "'{}'");

            migrationBuilder.AddColumn<bool>(
                name: "FightForArtifact",
                table: "Games",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<List<string>>(
                name: "NextMonsters",
                table: "Games",
                type: "text[]",
                nullable: false,
                defaultValueSql: "'{}'");

            migrationBuilder.AddColumn<List<string>>(
                name: "Companions",
                table: "GamePlayers",
                type: "text[]",
                nullable: false,
                defaultValueSql: "'{}'");

            migrationBuilder.AddColumn<List<string>>(
                name: "UsedCompanions",
                table: "GamePlayers",
                type: "text[]",
                nullable: false,
                defaultValueSql: "'{}'");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CompanionDeck",
                table: "Games");

            migrationBuilder.DropColumn(
                name: "CompanionOffer",
                table: "Games");

            migrationBuilder.DropColumn(
                name: "FightForArtifact",
                table: "Games");

            migrationBuilder.DropColumn(
                name: "NextMonsters",
                table: "Games");

            migrationBuilder.DropColumn(
                name: "Companions",
                table: "GamePlayers");

            migrationBuilder.DropColumn(
                name: "UsedCompanions",
                table: "GamePlayers");
        }
    }
}

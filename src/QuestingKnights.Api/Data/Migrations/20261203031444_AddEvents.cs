using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuestingKnights.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddEvents : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "AfterEvent",
                table: "Games",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "CurrentEvent",
                table: "Games",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<List<string>>(
                name: "EventDeck",
                table: "Games",
                type: "text[]",
                nullable: false,
                defaultValueSql: "'{}'");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AfterEvent",
                table: "Games");

            migrationBuilder.DropColumn(
                name: "CurrentEvent",
                table: "Games");

            migrationBuilder.DropColumn(
                name: "EventDeck",
                table: "Games");
        }
    }
}

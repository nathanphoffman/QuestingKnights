using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuestingKnights.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddKnightArrival : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "Arrival",
                table: "CharacterPicks",
                type: "integer",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Arrival",
                table: "CharacterPicks");
        }
    }
}

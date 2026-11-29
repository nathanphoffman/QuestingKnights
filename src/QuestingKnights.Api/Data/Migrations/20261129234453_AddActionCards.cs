using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace QuestingKnights.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddActionCards : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ActionCards",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Slug = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    Name = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: false),
                    Packet = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: true),
                    Variant = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    BasicText = table.Column<string>(type: "text", nullable: false),
                    PoweredText = table.Column<string>(type: "text", nullable: false),
                    CanPlaySideways = table.Column<bool>(type: "boolean", nullable: false),
                    Effects = table.Column<string>(type: "jsonb", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ActionCards", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ActionCards_Slug",
                table: "ActionCards",
                column: "Slug",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ActionCards");
        }
    }
}

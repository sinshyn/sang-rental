using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class ArticleDetails : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "SeoDescription",
                schema: "sangrental",
                table: "Articles",
                type: "nvarchar(300)",
                maxLength: 300,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SeoTitle",
                schema: "sangrental",
                table: "Articles",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Slug",
                schema: "sangrental",
                table: "Articles",
                type: "varchar(220)",
                unicode: false,
                maxLength: 220,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Summary",
                schema: "sangrental",
                table: "Articles",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Topic",
                schema: "sangrental",
                table: "Articles",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Articles_Slug",
                schema: "sangrental",
                table: "Articles",
                column: "Slug",
                unique: true,
                filter: "[Slug] IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Articles_Slug",
                schema: "sangrental",
                table: "Articles");

            migrationBuilder.DropColumn(
                name: "SeoDescription",
                schema: "sangrental",
                table: "Articles");

            migrationBuilder.DropColumn(
                name: "SeoTitle",
                schema: "sangrental",
                table: "Articles");

            migrationBuilder.DropColumn(
                name: "Slug",
                schema: "sangrental",
                table: "Articles");

            migrationBuilder.DropColumn(
                name: "Summary",
                schema: "sangrental",
                table: "Articles");

            migrationBuilder.DropColumn(
                name: "Topic",
                schema: "sangrental",
                table: "Articles");
        }
    }
}

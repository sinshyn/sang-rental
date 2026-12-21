using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class ArticleCover : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "CoverMediaId",
                schema: "sangrental",
                table: "Articles",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Articles_CoverMediaId",
                schema: "sangrental",
                table: "Articles",
                column: "CoverMediaId");

            migrationBuilder.AddForeignKey(
                name: "FK_Articles_ArticleMedia_CoverMediaId",
                schema: "sangrental",
                table: "Articles",
                column: "CoverMediaId",
                principalSchema: "sangrental",
                principalTable: "ArticleMedia",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Articles_ArticleMedia_CoverMediaId",
                schema: "sangrental",
                table: "Articles");

            migrationBuilder.DropIndex(
                name: "IX_Articles_CoverMediaId",
                schema: "sangrental",
                table: "Articles");

            migrationBuilder.DropColumn(
                name: "CoverMediaId",
                schema: "sangrental",
                table: "Articles");
        }
    }
}

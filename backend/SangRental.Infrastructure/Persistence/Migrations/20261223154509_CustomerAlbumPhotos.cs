using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class CustomerAlbumPhotos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "CustomerAlbumPhotos",
                schema: "sangrental",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    StorageKey = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    MediaType = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Caption = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    IsPublished = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedByReference = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CustomerAlbumPhotos", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CustomerAlbumPhotos_IsPublished_CreatedAtUtc",
                schema: "sangrental",
                table: "CustomerAlbumPhotos",
                columns: new[] { "IsPublished", "CreatedAtUtc" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CustomerAlbumPhotos",
                schema: "sangrental");
        }
    }
}

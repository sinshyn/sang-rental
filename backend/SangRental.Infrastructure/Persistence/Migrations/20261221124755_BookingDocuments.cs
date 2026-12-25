using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class BookingDocuments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "BookingDocuments",
                schema: "sangrental",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    BookingId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Kind = table.Column<string>(type: "varchar(20)", unicode: false, maxLength: 20, nullable: false),
                    StorageKey = table.Column<string>(type: "varchar(256)", unicode: false, maxLength: 256, nullable: false),
                    MediaType = table.Column<string>(type: "varchar(64)", unicode: false, maxLength: 64, nullable: false),
                    ContentHash = table.Column<byte[]>(type: "binary(32)", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    IsStored = table.Column<bool>(type: "bit", nullable: false),
                    DeleteAfterUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    DeletedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BookingDocuments", x => x.Id);
                    table.CheckConstraint("CK_BookingDocuments_DeleteDates", "[DeletedAtUtc] IS NULL OR ([DeleteAfterUtc] IS NOT NULL AND [DeletedAtUtc] >= [DeleteAfterUtc])");
                    table.CheckConstraint("CK_BookingDocuments_Kind", "[Kind] IN ('IdentityDocument','DrivingLicense')");
                    table.ForeignKey(
                        name: "FK_BookingDocuments_Bookings_BookingId",
                        column: x => x.BookingId,
                        principalSchema: "sangrental",
                        principalTable: "Bookings",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_BookingDocuments_BookingId_Kind",
                schema: "sangrental",
                table: "BookingDocuments",
                columns: new[] { "BookingId", "Kind" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_BookingDocuments_DeleteAfterUtc",
                schema: "sangrental",
                table: "BookingDocuments",
                column: "DeleteAfterUtc",
                filter: "[DeletedAtUtc] IS NULL AND [DeleteAfterUtc] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_BookingDocuments_StorageKey",
                schema: "sangrental",
                table: "BookingDocuments",
                column: "StorageKey",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "BookingDocuments",
                schema: "sangrental");
        }
    }
}

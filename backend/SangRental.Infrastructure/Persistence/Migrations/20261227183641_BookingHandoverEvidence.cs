using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class BookingHandoverEvidence : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "CompanySigningAssets",
                schema: "sangrental",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SignatureStorageKey = table.Column<string>(type: "varchar(256)", unicode: false, maxLength: 256, nullable: false),
                    SignatureHash = table.Column<byte[]>(type: "binary(32)", nullable: false),
                    SealStorageKey = table.Column<string>(type: "varchar(256)", unicode: false, maxLength: 256, nullable: false),
                    SealHash = table.Column<byte[]>(type: "binary(32)", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedByReference = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CompanySigningAssets", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "HandoverRecords",
                schema: "sangrental",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    BookingId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    CompanySigningAssetId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    CustomerSignatureStorageKey = table.Column<string>(type: "varchar(256)", unicode: false, maxLength: 256, nullable: false),
                    CustomerSignatureHash = table.Column<byte[]>(type: "binary(32)", nullable: false),
                    ProtectedReceiptSnapshot = table.Column<byte[]>(type: "varbinary(max)", nullable: false),
                    ReceiptSnapshotHash = table.Column<byte[]>(type: "binary(32)", nullable: false),
                    HandedOverAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedByReference = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HandoverRecords", x => x.Id);
                    table.ForeignKey(
                        name: "FK_HandoverRecords_Bookings_BookingId",
                        column: x => x.BookingId,
                        principalSchema: "sangrental",
                        principalTable: "Bookings",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_HandoverRecords_CompanySigningAssets_CompanySigningAssetId",
                        column: x => x.CompanySigningAssetId,
                        principalSchema: "sangrental",
                        principalTable: "CompanySigningAssets",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CompanySigningAssets_CreatedAtUtc",
                schema: "sangrental",
                table: "CompanySigningAssets",
                column: "CreatedAtUtc");

            migrationBuilder.CreateIndex(
                name: "IX_HandoverRecords_BookingId",
                schema: "sangrental",
                table: "HandoverRecords",
                column: "BookingId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_HandoverRecords_CompanySigningAssetId",
                schema: "sangrental",
                table: "HandoverRecords",
                column: "CompanySigningAssetId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "HandoverRecords",
                schema: "sangrental");

            migrationBuilder.DropTable(
                name: "CompanySigningAssets",
                schema: "sangrental");
        }
    }
}

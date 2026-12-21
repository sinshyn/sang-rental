using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class SePayTransactions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "PaymentReference",
                schema: "sangrental",
                table: "Bookings",
                type: "varchar(32)",
                unicode: false,
                maxLength: 32,
                nullable: false,
                defaultValue: "");

            migrationBuilder.CreateTable(
                name: "SePayTransactions",
                schema: "sangrental",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false),
                    BookingId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    Amount = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    Disposition = table.Column<string>(type: "nvarchar(16)", maxLength: 16, nullable: false),
                    ReceivedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SePayTransactions", x => x.Id);
                    table.CheckConstraint("CK_SePayTransactions_Amount", "[Amount] > 0");
                    table.CheckConstraint("CK_SePayTransactions_Disposition", "[Disposition] IN ('Confirmed','Reconcile')");
                    table.ForeignKey(
                        name: "FK_SePayTransactions_Bookings_BookingId",
                        column: x => x.BookingId,
                        principalSchema: "sangrental",
                        principalTable: "Bookings",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Bookings_PaymentReference",
                schema: "sangrental",
                table: "Bookings",
                column: "PaymentReference",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SePayTransactions_BookingId",
                schema: "sangrental",
                table: "SePayTransactions",
                column: "BookingId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "SePayTransactions",
                schema: "sangrental");

            migrationBuilder.DropIndex(
                name: "IX_Bookings_PaymentReference",
                schema: "sangrental",
                table: "Bookings");

            migrationBuilder.DropColumn(
                name: "PaymentReference",
                schema: "sangrental",
                table: "Bookings");
        }
    }
}

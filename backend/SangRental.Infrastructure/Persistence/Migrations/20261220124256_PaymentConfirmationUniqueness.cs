using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class PaymentConfirmationUniqueness : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_SePayTransactions_BookingId",
                schema: "sangrental",
                table: "SePayTransactions");

            migrationBuilder.CreateIndex(
                name: "IX_SePayTransactions_OneConfirmedPerBooking",
                schema: "sangrental",
                table: "SePayTransactions",
                column: "BookingId",
                unique: true,
                filter: "[Disposition] = N'Confirmed' AND [BookingId] IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_SePayTransactions_OneConfirmedPerBooking",
                schema: "sangrental",
                table: "SePayTransactions");

            migrationBuilder.CreateIndex(
                name: "IX_SePayTransactions_BookingId",
                schema: "sangrental",
                table: "SePayTransactions",
                column: "BookingId");
        }
    }
}

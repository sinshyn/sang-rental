using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class BookingRequestIdempotency : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<byte[]>(
                name: "RequestFingerprint",
                schema: "sangrental",
                table: "Bookings",
                type: "binary(32)",
                nullable: false,
                defaultValue: new byte[0]);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "RequestFingerprint",
                schema: "sangrental",
                table: "Bookings");
        }
    }
}

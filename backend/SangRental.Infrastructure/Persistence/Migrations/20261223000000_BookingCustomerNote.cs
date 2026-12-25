using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations;

[DbContext(typeof(SangRentalDbContext))]
[Migration("20261223000000_BookingCustomerNote")]
public partial class BookingCustomerNote : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder) => migrationBuilder.AddColumn<string>(
        name: "CustomerNote", schema: "sangrental", table: "Bookings", type: "nvarchar(1000)", maxLength: 1000, nullable: true);

    protected override void Down(MigrationBuilder migrationBuilder) => migrationBuilder.DropColumn(
        name: "CustomerNote", schema: "sangrental", table: "Bookings");
}

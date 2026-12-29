using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations;

[DbContext(typeof(SangRentalDbContext))]
[Migration("20261228170000_BookingProtectedIdentityNumber")]
public partial class BookingProtectedIdentityNumber : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder) => migrationBuilder.AddColumn<byte[]>(
        name: "ProtectedIdentityNumber", schema: "sangrental", table: "Bookings", type: "varbinary(max)", nullable: true);

    protected override void Down(MigrationBuilder migrationBuilder) => migrationBuilder.DropColumn(
        name: "ProtectedIdentityNumber", schema: "sangrental", table: "Bookings");
}

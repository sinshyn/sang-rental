using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations;

[DbContext(typeof(SangRentalDbContext))]
[Migration("20261230180000_BookingVatDetails")]
public partial class BookingVatDetails : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(name: "VatCompanyName", schema: "sangrental", table: "Bookings", type: "nvarchar(200)", maxLength: 200, nullable: true);
        migrationBuilder.AddColumn<string>(name: "VatTaxCode", schema: "sangrental", table: "Bookings", type: "nvarchar(50)", maxLength: 50, nullable: true);
        migrationBuilder.AddColumn<string>(name: "VatEmail", schema: "sangrental", table: "Bookings", type: "nvarchar(254)", maxLength: 254, nullable: true);
        migrationBuilder.AddColumn<string>(name: "VatAddress", schema: "sangrental", table: "Bookings", type: "nvarchar(500)", maxLength: 500, nullable: true);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(name: "VatCompanyName", schema: "sangrental", table: "Bookings");
        migrationBuilder.DropColumn(name: "VatTaxCode", schema: "sangrental", table: "Bookings");
        migrationBuilder.DropColumn(name: "VatEmail", schema: "sangrental", table: "Bookings");
        migrationBuilder.DropColumn(name: "VatAddress", schema: "sangrental", table: "Bookings");
    }
}

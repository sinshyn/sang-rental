using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable
namespace SangRental.Infrastructure.Persistence.Migrations;

[DbContext(typeof(SangRentalDbContext))]
[Migration("20261227030000_BrandLogo")]
public sealed class BrandLogo : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder) => migrationBuilder.AddColumn<string>(name: "LogoUrl", schema: "sangrental", table: "VehicleBrands", type: "nvarchar(2048)", maxLength: 2048, nullable: true);
    protected override void Down(MigrationBuilder migrationBuilder) => migrationBuilder.DropColumn(name: "LogoUrl", schema: "sangrental", table: "VehicleBrands");
}

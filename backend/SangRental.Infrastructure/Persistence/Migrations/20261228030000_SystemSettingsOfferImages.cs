using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
#nullable disable
namespace SangRental.Infrastructure.Persistence.Migrations;
[DbContext(typeof(SangRentalDbContext))]
[Migration("20261228030000_SystemSettingsOfferImages")]
public sealed class SystemSettingsOfferImages : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(name: "OfferOneImageUrl", schema: "sangrental", table: "SystemSettings", type: "nvarchar(2048)", maxLength: 2048, nullable: false, defaultValue: "");
        migrationBuilder.AddColumn<string>(name: "OfferTwoImageUrl", schema: "sangrental", table: "SystemSettings", type: "nvarchar(2048)", maxLength: 2048, nullable: false, defaultValue: "");
    }
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(name: "OfferOneImageUrl", schema: "sangrental", table: "SystemSettings");
        migrationBuilder.DropColumn(name: "OfferTwoImageUrl", schema: "sangrental", table: "SystemSettings");
    }
}

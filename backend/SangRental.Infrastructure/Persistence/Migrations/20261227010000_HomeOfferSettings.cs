using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations;

[DbContext(typeof(SangRentalDbContext))]
[Migration("20261227010000_HomeOfferSettings")]
public sealed class HomeOfferSettings : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        foreach (var name in new[] { "OfferOneTag", "OfferOneTitle", "OfferTwoTag", "OfferTwoTitle" })
            migrationBuilder.AddColumn<string>(name: name, schema: "sangrental", table: "SystemSettings", type: "nvarchar(200)", maxLength: 200, nullable: false, defaultValue: "");
        foreach (var name in new[] { "OfferOneDescription", "OfferTwoDescription" })
            migrationBuilder.AddColumn<string>(name: name, schema: "sangrental", table: "SystemSettings", type: "nvarchar(500)", maxLength: 500, nullable: false, defaultValue: "");
        migrationBuilder.AddColumn<decimal>(name: "OfferOnePercent", schema: "sangrental", table: "SystemSettings", type: "decimal(5,2)", precision: 5, scale: 2, nullable: true);
        migrationBuilder.AddColumn<decimal>(name: "OfferTwoPercent", schema: "sangrental", table: "SystemSettings", type: "decimal(5,2)", precision: 5, scale: 2, nullable: true);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        foreach (var name in new[] { "OfferOneTag", "OfferOneTitle", "OfferOneDescription", "OfferTwoTag", "OfferTwoTitle", "OfferTwoDescription" })
            migrationBuilder.DropColumn(name: name, schema: "sangrental", table: "SystemSettings");
        migrationBuilder.DropColumn(name: "OfferOnePercent", schema: "sangrental", table: "SystemSettings");
        migrationBuilder.DropColumn(name: "OfferTwoPercent", schema: "sangrental", table: "SystemSettings");
    }
}

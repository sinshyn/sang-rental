using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations;

[DbContext(typeof(SangRentalDbContext))]
[Migration("20261224000000_SystemSettingsDisplayAddress")]
public partial class SystemSettingsDisplayAddress : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder) => migrationBuilder.AddColumn<string>(
        name: "DisplayAddress", schema: "sangrental", table: "SystemSettings", type: "nvarchar(500)", maxLength: 500, nullable: false, defaultValue: "");

    protected override void Down(MigrationBuilder migrationBuilder) => migrationBuilder.DropColumn(
        name: "DisplayAddress", schema: "sangrental", table: "SystemSettings");
}

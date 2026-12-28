using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable
namespace SangRental.Infrastructure.Persistence.Migrations;

[DbContext(typeof(SangRentalDbContext))]
[Migration("20261227040000_SystemSettingsTaxCode")]
public sealed class SystemSettingsTaxCode : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder) => migrationBuilder.AddColumn<string>(name: "TaxCode", schema: "sangrental", table: "SystemSettings", type: "nvarchar(50)", maxLength: 50, nullable: false, defaultValue: "");
    protected override void Down(MigrationBuilder migrationBuilder) => migrationBuilder.DropColumn(name: "TaxCode", schema: "sangrental", table: "SystemSettings");
}

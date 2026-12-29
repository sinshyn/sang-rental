using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable
namespace SangRental.Infrastructure.Persistence.Migrations;

[DbContext(typeof(SangRentalDbContext))]
[Migration("20261228020000_SystemSettingsFavicon")]
public sealed class SystemSettingsFavicon : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder) =>
        migrationBuilder.AddColumn<string>(name: "FaviconUrl", schema: "sangrental", table: "SystemSettings",
            type: "nvarchar(2048)", maxLength: 2048, nullable: false, defaultValue: "");

    protected override void Down(MigrationBuilder migrationBuilder) =>
        migrationBuilder.DropColumn(name: "FaviconUrl", schema: "sangrental", table: "SystemSettings");
}

using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
#nullable disable
namespace SangRental.Infrastructure.Persistence.Migrations;
[DbContext(typeof(SangRentalDbContext))]
[Migration("20261227020000_InquiryImage")]
public sealed class InquiryImage : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder) => migrationBuilder.AddColumn<string>(name: "InquiryImageUrl", schema: "sangrental", table: "SystemSettings", type: "nvarchar(2048)", maxLength: 2048, nullable: false, defaultValue: "");
    protected override void Down(MigrationBuilder migrationBuilder) => migrationBuilder.DropColumn(name: "InquiryImageUrl", schema: "sangrental", table: "SystemSettings");
}

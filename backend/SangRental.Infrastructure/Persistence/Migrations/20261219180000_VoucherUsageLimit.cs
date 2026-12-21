using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace SangRental.Infrastructure.Persistence.Migrations;

[DbContext(typeof(SangRentalDbContext))]
[Migration("20261219180000_VoucherUsageLimit")]
public sealed class VoucherUsageLimit : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<int>(name: "UsageLimit", schema: "sangrental", table: "Vouchers", type: "int", nullable: true);
        migrationBuilder.AddCheckConstraint(name: "CK_Vouchers_UsageLimit", schema: "sangrental", table: "Vouchers", sql: "[UsageLimit] IS NULL OR [UsageLimit] > 0");
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropCheckConstraint(name: "CK_Vouchers_UsageLimit", schema: "sangrental", table: "Vouchers");
        migrationBuilder.DropColumn(name: "UsageLimit", schema: "sangrental", table: "Vouchers");
    }
}

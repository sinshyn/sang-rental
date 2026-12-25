using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using SangRental.Infrastructure.Persistence;

#nullable disable
namespace SangRental.Infrastructure.Persistence.CustomerIdentityMigrations;

[DbContext(typeof(CustomerIdentityDbContext))]
[Migration("20261227000000_CustomerAccountStatus")]
public sealed class CustomerAccountStatus : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<DateTime>(name: "CreatedAtUtc", schema: "customer_identity", table: "Users", type: "datetime2", nullable: true);
        migrationBuilder.AddColumn<bool>(name: "IsActive", schema: "customer_identity", table: "Users", type: "bit", nullable: false, defaultValue: true);
    }
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(name: "CreatedAtUtc", schema: "customer_identity", table: "Users");
        migrationBuilder.DropColumn(name: "IsActive", schema: "customer_identity", table: "Users");
    }
}

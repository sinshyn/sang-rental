using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable
namespace SangRental.Infrastructure.Persistence.CustomerIdentityMigrations;

[DbContext(typeof(CustomerIdentityDbContext))]
[Migration("20261228160000_CustomerNormalizedPhone")]
public sealed class CustomerNormalizedPhone : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(name: "NormalizedPhone", schema: "customer_identity", table: "Users", type: "nvarchar(15)", maxLength: 15, nullable: true);
        migrationBuilder.CreateIndex(name: "IX_Users_NormalizedPhone", schema: "customer_identity", table: "Users", column: "NormalizedPhone", unique: true, filter: "[NormalizedPhone] IS NOT NULL");
    }
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropIndex(name: "IX_Users_NormalizedPhone", schema: "customer_identity", table: "Users");
        migrationBuilder.DropColumn(name: "NormalizedPhone", schema: "customer_identity", table: "Users");
    }
}

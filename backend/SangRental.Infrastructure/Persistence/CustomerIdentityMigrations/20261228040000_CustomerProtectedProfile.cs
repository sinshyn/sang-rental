using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable
namespace SangRental.Infrastructure.Persistence.CustomerIdentityMigrations;

[DbContext(typeof(CustomerIdentityDbContext))]
[Migration("20261228040000_CustomerProtectedProfile")]
public sealed class CustomerProtectedProfile : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder) => migrationBuilder.AddColumn<byte[]>(name: "ProtectedProfile", schema: "customer_identity", table: "Users", type: "varbinary(max)", nullable: true);
    protected override void Down(MigrationBuilder migrationBuilder) => migrationBuilder.DropColumn(name: "ProtectedProfile", schema: "customer_identity", table: "Users");
}

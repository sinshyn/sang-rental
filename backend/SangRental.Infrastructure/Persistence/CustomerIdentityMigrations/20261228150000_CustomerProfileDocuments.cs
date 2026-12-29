using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable
namespace SangRental.Infrastructure.Persistence.CustomerIdentityMigrations;

[DbContext(typeof(CustomerIdentityDbContext))]
[Migration("20261228150000_CustomerProfileDocuments")]
public sealed class CustomerProfileDocuments : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(name: "ProfileDocuments", schema: "customer_identity", columns: table => new
        {
            Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
            CustomerId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
            Kind = table.Column<string>(type: "nvarchar(24)", maxLength: 24, nullable: false),
            StorageKey = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
            MediaType = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
            State = table.Column<string>(type: "nvarchar(16)", maxLength: 16, nullable: false),
            CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
        }, constraints: table => table.PrimaryKey("PK_ProfileDocuments", x => x.Id));
        migrationBuilder.CreateIndex(name: "IX_ProfileDocuments_StorageKey", schema: "customer_identity", table: "ProfileDocuments", column: "StorageKey", unique: true);
        migrationBuilder.CreateIndex(name: "IX_ProfileDocuments_State", schema: "customer_identity", table: "ProfileDocuments", column: "State");
        migrationBuilder.CreateIndex(name: "IX_ProfileDocuments_CustomerId_Kind", schema: "customer_identity", table: "ProfileDocuments", columns: new[] { "CustomerId", "Kind" }, unique: true, filter: "[State] = 'Active'");
    }

    protected override void Down(MigrationBuilder migrationBuilder) => migrationBuilder.DropTable(name: "ProfileDocuments", schema: "customer_identity");
}

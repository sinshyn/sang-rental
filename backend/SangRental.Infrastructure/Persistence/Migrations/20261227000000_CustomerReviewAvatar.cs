using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace SangRental.Infrastructure.Persistence.Migrations;

[DbContext(typeof(SangRentalDbContext))]
[Migration("20261227000000_CustomerReviewAvatar")]
public partial class CustomerReviewAvatar : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(name: "AvatarStorageKey", schema: "sangrental", table: "CustomerReviews", type: "nvarchar(500)", maxLength: 500, nullable: true);
        migrationBuilder.AddColumn<string>(name: "AvatarMediaType", schema: "sangrental", table: "CustomerReviews", type: "nvarchar(100)", maxLength: 100, nullable: true);
    }
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(name: "AvatarStorageKey", schema: "sangrental", table: "CustomerReviews");
        migrationBuilder.DropColumn(name: "AvatarMediaType", schema: "sangrental", table: "CustomerReviews");
    }
}

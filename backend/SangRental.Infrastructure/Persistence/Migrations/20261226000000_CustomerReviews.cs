using System;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using SangRental.Infrastructure.Persistence;

#nullable disable
namespace SangRental.Infrastructure.Persistence.Migrations;

[DbContext(typeof(SangRentalDbContext))]
[Migration("20261226000000_CustomerReviews")]
public partial class CustomerReviews : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(name: "CustomerReviews", schema: "sangrental", columns: table => new
        {
            Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
            CustomerName = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
            Content = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
            Rating = table.Column<int>(type: "int", nullable: false),
            Source = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
            IsPublished = table.Column<bool>(type: "bit", nullable: false),
            CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
            CreatedByReference = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
            RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
        }, constraints: table => { table.PrimaryKey("PK_CustomerReviews", x => x.Id); table.CheckConstraint("CK_CustomerReviews_Rating", "[Rating] BETWEEN 1 AND 5"); });
        migrationBuilder.CreateIndex(name: "IX_CustomerReviews_IsPublished_CreatedAtUtc", schema: "sangrental", table: "CustomerReviews", columns: new[] { "IsPublished", "CreatedAtUtc" });
    }
    protected override void Down(MigrationBuilder migrationBuilder) => migrationBuilder.DropTable(name: "CustomerReviews", schema: "sangrental");
}

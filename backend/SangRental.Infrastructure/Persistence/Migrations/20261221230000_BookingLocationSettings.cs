using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable
namespace SangRental.Infrastructure.Persistence.Migrations;

[DbContext(typeof(SangRentalDbContext))]
[Migration("20261221230000_BookingLocationSettings")]
public partial class BookingLocationSettings : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder) => migrationBuilder.CreateTable(
        name: "BookingLocationSettings", schema: "sangrental",
        columns: table => new
        {
            Id = table.Column<int>(type: "int", nullable: false),
            LocationsJson = table.Column<string>(type: "nvarchar(max)", maxLength: 25000, nullable: false),
            RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
        },
        constraints: table => { table.PrimaryKey("PK_BookingLocationSettings", x => x.Id); table.CheckConstraint("CK_BookingLocationSettings_Singleton", "[Id] = 1"); });

    protected override void Down(MigrationBuilder migrationBuilder) => migrationBuilder.DropTable(name: "BookingLocationSettings", schema: "sangrental");
}

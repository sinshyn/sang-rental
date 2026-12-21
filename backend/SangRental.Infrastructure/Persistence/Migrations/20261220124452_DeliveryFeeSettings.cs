using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class DeliveryFeeSettings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "DeliveryFeeSettings",
                schema: "sangrental",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false),
                    BandsJson = table.Column<string>(type: "nvarchar(max)", maxLength: 4096, nullable: false),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DeliveryFeeSettings", x => x.Id);
                    table.CheckConstraint("CK_DeliveryFeeSettings_Singleton", "[Id] = 1");
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "DeliveryFeeSettings",
                schema: "sangrental");
        }
    }
}

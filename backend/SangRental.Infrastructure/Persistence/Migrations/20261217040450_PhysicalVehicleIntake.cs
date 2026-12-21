using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class PhysicalVehicleIntake : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "EngineNumber",
                schema: "sangrental",
                table: "PhysicalVehicles",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "InspectionExpiresOn",
                schema: "sangrental",
                table: "PhysicalVehicles",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "InsuranceExpiresOn",
                schema: "sangrental",
                table: "PhysicalVehicles",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Notes",
                schema: "sangrental",
                table: "PhysicalVehicles",
                type: "nvarchar(max)",
                maxLength: 5000,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "PhysicalVehicleMedia",
                schema: "sangrental",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    PhysicalVehicleId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Kind = table.Column<string>(type: "varchar(32)", unicode: false, maxLength: 32, nullable: false),
                    StorageKey = table.Column<string>(type: "nvarchar(240)", maxLength: 240, nullable: false),
                    MediaType = table.Column<string>(type: "varchar(32)", unicode: false, maxLength: 32, nullable: false),
                    IsPrimary = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedByReference = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PhysicalVehicleMedia", x => x.Id);
                    table.CheckConstraint("CK_PhysicalVehicleMedia_Kind", "[Kind] IN ('VehiclePhoto','RegistrationDocument')");
                    table.ForeignKey(
                        name: "FK_PhysicalVehicleMedia_PhysicalVehicles_PhysicalVehicleId",
                        column: x => x.PhysicalVehicleId,
                        principalSchema: "sangrental",
                        principalTable: "PhysicalVehicles",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateIndex(
                name: "IX_PhysicalVehicleMedia_PhysicalVehicleId",
                schema: "sangrental",
                table: "PhysicalVehicleMedia",
                column: "PhysicalVehicleId");

            migrationBuilder.CreateIndex(
                name: "IX_PhysicalVehicleMedia_PrimaryPhoto",
                schema: "sangrental",
                table: "PhysicalVehicleMedia",
                column: "PhysicalVehicleId",
                unique: true,
                filter: "[Kind] = 'VehiclePhoto' AND [IsPrimary] = 1");

            migrationBuilder.CreateIndex(
                name: "IX_PhysicalVehicleMedia_StorageKey",
                schema: "sangrental",
                table: "PhysicalVehicleMedia",
                column: "StorageKey",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PhysicalVehicleMedia",
                schema: "sangrental");

            migrationBuilder.DropColumn(
                name: "EngineNumber",
                schema: "sangrental",
                table: "PhysicalVehicles");

            migrationBuilder.DropColumn(
                name: "InspectionExpiresOn",
                schema: "sangrental",
                table: "PhysicalVehicles");

            migrationBuilder.DropColumn(
                name: "InsuranceExpiresOn",
                schema: "sangrental",
                table: "PhysicalVehicles");

            migrationBuilder.DropColumn(
                name: "Notes",
                schema: "sangrental",
                table: "PhysicalVehicles");
        }
    }
}

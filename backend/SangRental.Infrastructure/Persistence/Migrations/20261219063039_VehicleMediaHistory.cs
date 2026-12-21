using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class VehicleMediaHistory : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_PhysicalVehicleMedia_PrimaryPhoto",
                schema: "sangrental",
                table: "PhysicalVehicleMedia");

            migrationBuilder.AddColumn<DateTime>(
                name: "RetiredAtUtc",
                schema: "sangrental",
                table: "PhysicalVehicleMedia",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "RetiredByReference",
                schema: "sangrental",
                table: "PhysicalVehicleMedia",
                type: "nvarchar(128)",
                maxLength: 128,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_PhysicalVehicleMedia_PrimaryPhoto",
                schema: "sangrental",
                table: "PhysicalVehicleMedia",
                column: "PhysicalVehicleId",
                unique: true,
                filter: "[Kind] = 'VehiclePhoto' AND [IsPrimary] = 1 AND [RetiredAtUtc] IS NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_PhysicalVehicleMedia_PrimaryPhoto",
                schema: "sangrental",
                table: "PhysicalVehicleMedia");

            migrationBuilder.DropColumn(
                name: "RetiredAtUtc",
                schema: "sangrental",
                table: "PhysicalVehicleMedia");

            migrationBuilder.DropColumn(
                name: "RetiredByReference",
                schema: "sangrental",
                table: "PhysicalVehicleMedia");

            migrationBuilder.CreateIndex(
                name: "IX_PhysicalVehicleMedia_PrimaryPhoto",
                schema: "sangrental",
                table: "PhysicalVehicleMedia",
                column: "PhysicalVehicleId",
                unique: true,
                filter: "[Kind] = 'VehiclePhoto' AND [IsPrimary] = 1");
        }
    }
}

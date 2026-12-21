using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class BookingHolds : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "BookingHolds",
                schema: "sangrental",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    VehicleModelId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    PhysicalVehicleId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    PickupUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ReturnUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ReservedStartUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ReservedEndUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ExpiresAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(16)", maxLength: 16, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BookingHolds", x => x.Id);
                    table.CheckConstraint("CK_BookingHolds_Interval", "[PickupUtc] < [ReturnUtc] AND [ReservedStartUtc] <= [PickupUtc] AND [ReturnUtc] <= [ReservedEndUtc] AND [CreatedAtUtc] < [ExpiresAtUtc]");
                    table.CheckConstraint("CK_BookingHolds_Status", "[Status] IN ('Held','Confirmed','Cancelled')");
                    table.ForeignKey(
                        name: "FK_BookingHolds_PhysicalVehicles_PhysicalVehicleId",
                        column: x => x.PhysicalVehicleId,
                        principalSchema: "sangrental",
                        principalTable: "PhysicalVehicles",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_BookingHolds_VehicleModels_VehicleModelId",
                        column: x => x.VehicleModelId,
                        principalSchema: "sangrental",
                        principalTable: "VehicleModels",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Inquiries",
                schema: "sangrental",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    CustomerName = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Phone = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    VehicleInterest = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    PickupLocation = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    Note = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Inquiries", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_BookingHolds_PhysicalVehicleId_ReservedStartUtc_ReservedEndUtc",
                schema: "sangrental",
                table: "BookingHolds",
                columns: new[] { "PhysicalVehicleId", "ReservedStartUtc", "ReservedEndUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_BookingHolds_VehicleModelId",
                schema: "sangrental",
                table: "BookingHolds",
                column: "VehicleModelId");

            migrationBuilder.CreateIndex(
                name: "IX_Inquiries_CreatedAtUtc_Id",
                schema: "sangrental",
                table: "Inquiries",
                columns: new[] { "CreatedAtUtc", "Id" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "BookingHolds",
                schema: "sangrental");

            migrationBuilder.DropTable(
                name: "Inquiries",
                schema: "sangrental");
        }
    }
}

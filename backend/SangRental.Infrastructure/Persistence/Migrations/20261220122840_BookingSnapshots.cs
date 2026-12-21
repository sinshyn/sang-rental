using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class BookingSnapshots : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Bookings",
                schema: "sangrental",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    HoldId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    CustomerName = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Phone = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    PickupLocation = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    ReturnLocation = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    DailyRate = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    ChargeableDays = table.Column<decimal>(type: "decimal(10,4)", precision: 10, scale: 4, nullable: false),
                    RentalAmount = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    DiscountAmount = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    DeliveryFee = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    TotalAmount = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    DueNow = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    DueAtPickup = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    PaymentChoice = table.Column<string>(type: "nvarchar(16)", maxLength: 16, nullable: false),
                    VoucherSnapshotJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    DeliveryPolicySnapshotJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Bookings", x => x.Id);
                    table.CheckConstraint("CK_Bookings_Amounts", "[DailyRate] > 0 AND [ChargeableDays] > 0 AND [RentalAmount] >= 0 AND [DiscountAmount] >= 0 AND [DiscountAmount] <= [RentalAmount] AND [DeliveryFee] >= 0 AND [TotalAmount] = [RentalAmount] - [DiscountAmount] + [DeliveryFee] AND [DueNow] > 0 AND [DueAtPickup] >= 0 AND [DueNow] + [DueAtPickup] = [TotalAmount]");
                    table.CheckConstraint("CK_Bookings_PaymentChoice", "[PaymentChoice] IN ('Full','Advance')");
                    table.ForeignKey(
                        name: "FK_Bookings_BookingHolds_HoldId",
                        column: x => x.HoldId,
                        principalSchema: "sangrental",
                        principalTable: "BookingHolds",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Bookings_HoldId",
                schema: "sangrental",
                table: "Bookings",
                column: "HoldId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Bookings",
                schema: "sangrental");
        }
    }
}

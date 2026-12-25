using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class BookingCustomerOwnership : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "CustomerId",
                schema: "sangrental",
                table: "Bookings",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Bookings_CustomerId",
                schema: "sangrental",
                table: "Bookings",
                column: "CustomerId");

            // Customer Identity is managed by a separate DbContext and migration history.
            migrationBuilder.AddForeignKey(
                name: "FK_Bookings_CustomerIdentity_Users_CustomerId",
                schema: "sangrental",
                table: "Bookings",
                column: "CustomerId",
                principalSchema: "customer_identity",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Bookings_CustomerIdentity_Users_CustomerId",
                schema: "sangrental",
                table: "Bookings");
            migrationBuilder.DropIndex(
                name: "IX_Bookings_CustomerId",
                schema: "sangrental",
                table: "Bookings");

            migrationBuilder.DropColumn(
                name: "CustomerId",
                schema: "sangrental",
                table: "Bookings");
        }
    }
}


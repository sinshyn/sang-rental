using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class PaymentReconciliationHistory : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "PaymentReconciliationEvents",
                schema: "sangrental",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    TransactionId = table.Column<long>(type: "bigint", nullable: false),
                    Sequence = table.Column<int>(type: "int", nullable: false),
                    Status = table.Column<string>(type: "varchar(16)", unicode: false, maxLength: 16, nullable: false),
                    Note = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    ActorReference = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    OccurredAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PaymentReconciliationEvents", x => x.Id);
                    table.CheckConstraint("CK_PaymentReconciliationEvents_Sequence", "[Sequence] > 0");
                    table.CheckConstraint("CK_PaymentReconciliationEvents_Status", "[Status] IN ('InProgress','Handled','Reopened')");
                    table.ForeignKey(
                        name: "FK_PaymentReconciliationEvents_SePayTransactions_TransactionId",
                        column: x => x.TransactionId,
                        principalSchema: "sangrental",
                        principalTable: "SePayTransactions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_PaymentReconciliationEvents_TransactionId_Sequence",
                schema: "sangrental",
                table: "PaymentReconciliationEvents",
                columns: new[] { "TransactionId", "Sequence" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PaymentReconciliationEvents",
                schema: "sangrental");
        }
    }
}

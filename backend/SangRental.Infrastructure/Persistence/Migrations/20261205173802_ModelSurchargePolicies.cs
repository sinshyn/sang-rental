using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class ModelSurchargePolicies : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ModelSurchargePolicies",
                schema: "sangrental",
                columns: table => new
                {
                    VehicleModelId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    FirstThresholdMinutes = table.Column<int>(type: "int", nullable: false),
                    FirstPercent = table.Column<decimal>(type: "decimal(5,2)", precision: 5, scale: 2, nullable: false),
                    SecondThresholdMinutes = table.Column<int>(type: "int", nullable: false),
                    SecondPercent = table.Column<decimal>(type: "decimal(5,2)", precision: 5, scale: 2, nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedByReference = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ModelSurchargePolicies", x => x.VehicleModelId);
                    table.CheckConstraint("CK_ModelSurchargePolicies_Percent", "[FirstPercent] >= 0 AND [SecondPercent] >= [FirstPercent] AND [SecondPercent] <= 100");
                    table.CheckConstraint("CK_ModelSurchargePolicies_Thresholds", "[FirstThresholdMinutes] > 0 AND [SecondThresholdMinutes] > [FirstThresholdMinutes] AND [SecondThresholdMinutes] < 1440");
                    table.ForeignKey(
                        name: "FK_ModelSurchargePolicies_VehicleModels_VehicleModelId",
                        column: x => x.VehicleModelId,
                        principalSchema: "sangrental",
                        principalTable: "VehicleModels",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            // Preserve the shared policy for all models that exist before this migration.
            migrationBuilder.Sql("""
                INSERT INTO [sangrental].[ModelSurchargePolicies]
                    ([VehicleModelId], [FirstThresholdMinutes], [FirstPercent], [SecondThresholdMinutes], [SecondPercent], [UpdatedAtUtc], [UpdatedByReference])
                SELECT m.[Id], p.[FirstThresholdMinutes], p.[FirstPercent], p.[SecondThresholdMinutes], p.[SecondPercent], p.[UpdatedAtUtc], p.[UpdatedByReference]
                FROM [sangrental].[VehicleModels] AS m
                CROSS JOIN [sangrental].[RentalSurchargePolicies] AS p;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ModelSurchargePolicies",
                schema: "sangrental");
        }
    }
}

using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SangRental.Infrastructure.Persistence.Migrations;

[DbContext(typeof(SangRentalDbContext))]
[Migration("20261225000000_CustomerAlbumDisplayOrder")]
public partial class CustomerAlbumDisplayOrder : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateSequence<long>(name: "CustomerAlbumDisplayOrder", schema: "sangrental");
        migrationBuilder.AddColumn<long>(name: "DisplayOrder", schema: "sangrental", table: "CustomerAlbumPhotos", type: "bigint", nullable: false, defaultValueSql: "NEXT VALUE FOR [sangrental].[CustomerAlbumDisplayOrder]");
        migrationBuilder.Sql("""
            WITH ordered AS (
                SELECT [Id], ROW_NUMBER() OVER (ORDER BY [CreatedAtUtc] DESC, [Id] DESC) AS position
                FROM [sangrental].[CustomerAlbumPhotos]
            )
            UPDATE photo SET [DisplayOrder] = ordered.position
            FROM [sangrental].[CustomerAlbumPhotos] AS photo INNER JOIN ordered ON ordered.[Id] = photo.[Id];
            DECLARE @next bigint = COALESCE((SELECT MAX([DisplayOrder]) FROM [sangrental].[CustomerAlbumPhotos]), 0) + 1;
            DECLARE @sql nvarchar(200) = N'ALTER SEQUENCE [sangrental].[CustomerAlbumDisplayOrder] RESTART WITH ' + CONVERT(nvarchar(20), @next);
            EXEC sys.sp_executesql @sql;
            """);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(name: "DisplayOrder", schema: "sangrental", table: "CustomerAlbumPhotos");
        migrationBuilder.DropSequence(name: "CustomerAlbumDisplayOrder", schema: "sangrental");
    }
}

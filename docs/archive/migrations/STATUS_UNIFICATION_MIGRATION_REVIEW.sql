BEGIN TRANSACTION;
DELETE ci FROM [sangrental].[MaintenanceChecklistItems] ci
JOIN [sangrental].[MaintenanceEpisodes] e ON e.Id = ci.MaintenanceEpisodeId
JOIN [sangrental].[PhysicalVehicles] v ON v.Id = e.PhysicalVehicleId
JOIN [sangrental].[VehicleModels] m ON m.Id = v.VehicleModelId;
DELETE e FROM [sangrental].[MaintenanceEpisodes] e
JOIN [sangrental].[PhysicalVehicles] v ON v.Id = e.PhysicalVehicleId
JOIN [sangrental].[VehicleModels] m ON m.Id = v.VehicleModelId;
DELETE r FROM [sangrental].[VehicleRegistrations] r
JOIN [sangrental].[PhysicalVehicles] v ON v.Id = r.PhysicalVehicleId
JOIN [sangrental].[VehicleModels] m ON m.Id = v.VehicleModelId;
DELETE h FROM [sangrental].[VehicleOperationalStatusHistories] h
JOIN [sangrental].[PhysicalVehicles] v ON v.Id = h.PhysicalVehicleId
JOIN [sangrental].[VehicleModels] m ON m.Id = v.VehicleModelId;
DELETE i FROM [sangrental].[VehicleInspections] i
JOIN [sangrental].[PhysicalVehicles] v ON v.Id = i.PhysicalVehicleId
JOIN [sangrental].[VehicleModels] m ON m.Id = v.VehicleModelId;
DELETE v FROM [sangrental].[PhysicalVehicles] v
JOIN [sangrental].[VehicleModels] m ON m.Id = v.VehicleModelId;
DELETE t FROM [sangrental].[VehicleModelImageTranslations] t
JOIN [sangrental].[VehicleModelImages] i ON i.Id = t.VehicleModelImageId
JOIN [sangrental].[VehicleModels] m ON m.Id = i.VehicleModelId;
DELETE i FROM [sangrental].[VehicleModelImages] i
JOIN [sangrental].[VehicleModels] m ON m.Id = i.VehicleModelId;
DELETE s FROM [sangrental].[VehicleModelSpecifications] s
JOIN [sangrental].[VehicleModels] m ON m.Id = s.VehicleModelId;
DELETE t FROM [sangrental].[VehicleModelTranslations] t
JOIN [sangrental].[VehicleModels] m ON m.Id = t.VehicleModelId;
DELETE FROM [sangrental].[VehicleModels];
DELETE t FROM [sangrental].[VehicleCategoryTranslations] t
JOIN [sangrental].[VehicleCategories] c ON c.Id = t.VehicleCategoryId;
DELETE FROM [sangrental].[VehicleCategories];

ALTER TABLE [sangrental].[VehicleModels] DROP CONSTRAINT [CK_VehicleModels_Lifecycle];

ALTER TABLE [sangrental].[VehicleModels] DROP CONSTRAINT [CK_VehicleModels_Publication];

ALTER TABLE [sangrental].[VehicleCategories] DROP CONSTRAINT [CK_VehicleCategories_Lifecycle];

ALTER TABLE [sangrental].[VehicleCategories] DROP CONSTRAINT [CK_VehicleCategories_Publication];

DECLARE @var nvarchar(max);
SELECT @var = QUOTENAME([d].[name])
FROM [sys].[default_constraints] [d]
INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
WHERE ([d].[parent_object_id] = OBJECT_ID(N'[sangrental].[VehicleModels]') AND [c].[name] = N'LifecycleStatus');
IF @var IS NOT NULL EXEC(N'ALTER TABLE [sangrental].[VehicleModels] DROP CONSTRAINT ' + @var + ';');
ALTER TABLE [sangrental].[VehicleModels] DROP COLUMN [LifecycleStatus];

DECLARE @var1 nvarchar(max);
SELECT @var1 = QUOTENAME([d].[name])
FROM [sys].[default_constraints] [d]
INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
WHERE ([d].[parent_object_id] = OBJECT_ID(N'[sangrental].[VehicleCategories]') AND [c].[name] = N'LifecycleStatus');
IF @var1 IS NOT NULL EXEC(N'ALTER TABLE [sangrental].[VehicleCategories] DROP CONSTRAINT ' + @var1 + ';');
ALTER TABLE [sangrental].[VehicleCategories] DROP COLUMN [LifecycleStatus];

EXEC sp_rename N'[sangrental].[VehicleModels].[PublicationStatus]', N'Status', 'COLUMN';

EXEC sp_rename N'[sangrental].[VehicleModels].[IX_VehicleModels_VehicleCategoryId_PublicationStatus]', N'IX_VehicleModels_VehicleCategoryId_Status', 'INDEX';

EXEC sp_rename N'[sangrental].[VehicleCategories].[PublicationStatus]', N'Status', 'COLUMN';

ALTER TABLE [sangrental].[VehicleModels] ADD [StatusBeforeCategoryInactive] varchar(16) NULL;

ALTER TABLE [sangrental].[VehicleModels] ADD CONSTRAINT [CK_VehicleModels_Status] CHECK ([Status] IN ('Active','Paused','Discontinued'));

ALTER TABLE [sangrental].[VehicleModels] ADD CONSTRAINT [CK_VehicleModels_StatusBeforeCategoryInactive] CHECK ([StatusBeforeCategoryInactive] IS NULL OR [StatusBeforeCategoryInactive] IN ('Active','Paused','Discontinued'));

ALTER TABLE [sangrental].[VehicleCategories] ADD CONSTRAINT [CK_VehicleCategories_Status] CHECK ([Status] IN ('Active','Paused','Discontinued'));

INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
VALUES (N'20261201140100_UnifyCatalogStatus', N'10.0.13');

COMMIT;
GO


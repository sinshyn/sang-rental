using System.ComponentModel.DataAnnotations;

namespace SangRental.Application.CatalogFleet;

public sealed record CreateCategoryRequest(
    [property: Required, RegularExpression("^(Motorcycle|Car)$")] string VehicleFamilyCode,
    [property: Required, StringLength(160, MinimumLength = 1)] string NameVi, bool IsActive = false);
public sealed record CreateBrandRequest(
    [property: Required, StringLength(160, MinimumLength = 1)] string DisplayName, string? LogoUrl = null);
public sealed record CreateModelRequest(
    Guid CategoryId,
    Guid BrandId,
    [property: Required, RegularExpression("^[a-z0-9][a-z0-9_-]{0,63}$")] string Code,
    [property: Required, StringLength(160, MinimumLength = 1)] string CommercialName, bool IsActive = false);
public sealed record CreateVehicleRequest(
    Guid ModelId,
    [property: Required, StringLength(64, MinimumLength = 1)] string AssetCode,
    [property: StringLength(100)] string? Vin,
    bool ConfirmInitialInspection);
public sealed record ChangeVehicleLifecycleRequest(
    [property: Required, StringLength(1000, MinimumLength = 1)] string Reason,
    bool ConfirmInspection = false);
public sealed record UpdateVehicleProfileRequest(
    Guid ModelId,
    [property: StringLength(80)] string? ColorName,
    short? ManufacturingYear,
    [property: StringLength(100)] string? Vin,
    [property: Required, StringLength(1000)] string Reason,
    ChangeVehicleRegistrationRequest? Registration = null,
    [property: StringLength(100)] string? EngineNumber = null,
    bool UpdateEngineNumber = false);
public sealed record ChangeVehicleRegistrationRequest(
    [property: Required, RegularExpression("^[A-Z]{2}$")] string JurisdictionCode,
    [property: Required, StringLength(32)] string Plate,
    [property: Required, StringLength(1000)] string Reason);
public sealed record VehicleRegistrationSummary(Guid Id, string JurisdictionCode, string Plate,
    DateTime ValidFromUtc, DateTime? ValidToUtc, string? ClosureReason);
public sealed record VehicleDetails(Guid Id, Guid ModelId, string AssetCode, string? Vin,
    string RecordLifecycle, string OperationalStatus, DateTime? ReadyForRentAtUtc,
    DateTime? RetiredAtUtc, string? RetirementReason, string RowVersion,
    string? ColorName, short? ManufacturingYear, string? EngineNumber, DateOnly? InsuranceExpiresOn,
    DateOnly? InspectionExpiresOn, string? Notes, bool RentalInProgress);
public sealed record ScheduleMaintenanceRequest(
    DateTime ScheduledStartUtc, DateTime? ScheduledEndUtc,
    [property: Required, StringLength(1000, MinimumLength = 1)] string Reason);
public sealed record AddMaintenanceTaskRequest(Guid? TemplateId,
    [property: StringLength(200)] string? CustomTitleVi);
public sealed record SetMaintenanceTaskRequest(
    [property: Required, RegularExpression("^(Completed|Skipped)$")] string Status,
    [property: StringLength(2000)] string? Note, [property: StringLength(1000)] string? SkipReason);
public sealed record CategorySummary(Guid Id, string Code, string VehicleFamilyCode, string Status, string RowVersion);
public sealed record ChangeCatalogStatusRequest(string Status);
public sealed record BrandSummary(Guid Id, string Code, string DisplayName, string RowVersion);
public sealed record ModelSummary(Guid Id, string Code, string CommercialName, string Status, string RowVersion);
public sealed record VehicleSummary(Guid Id, Guid ModelId, string AssetCode, string RecordLifecycle, string OperationalStatus, string RowVersion, Guid? PrimaryPhotoId, string? CurrentPlate, string? ColorName, bool RentalInProgress, bool ReturnDueSoon);
public sealed record MaintenanceSummary(Guid Id, Guid VehicleId, DateTime ScheduledStartUtc, DateTime? ScheduledEndUtc,
    string Status, DateTime? ActualEndUtc, string RowVersion, string? Reason = null);
public sealed record MaintenanceTaskSummary(Guid Id, string TitleVi, string Status, string RowVersion);

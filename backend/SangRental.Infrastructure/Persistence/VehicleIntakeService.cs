using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;

namespace SangRental.Infrastructure.Persistence;

public sealed record VehicleIntakeRequest(Guid RequestId, Guid ModelId, string Plate, string Color,
    short? ManufacturingYear, string? Vin, string? EngineNumber,
    DateOnly? InsuranceExpiresOn, DateOnly? InspectionExpiresOn, string? Notes, bool Ready);
public sealed record VehicleIntakeMedia(string Kind, string StorageKey, string MediaType, bool IsPrimary);

public static class VehicleIntakeValidation
{
    public static string NormalizePlate(string? value)
    {
        var plate = value?.Trim();
        if (string.IsNullOrEmpty(plate) || plate.Length > 32 || plate.Any(c => !char.IsAsciiLetterOrDigit(c) && c is not (' ' or '.' or '-')))
            throw new ValidationException("vehicle.invalid_plate");
        var normalized = new string(plate.Where(char.IsAsciiLetterOrDigit).ToArray()).ToUpperInvariant();
        return normalized.Length == 0 ? throw new ValidationException("vehicle.invalid_plate") : normalized;
    }
}

public sealed partial class CatalogFleetCommandService
{
    public async Task<Guid> CreateVehicleIntakeAsync(VehicleIntakeRequest request, IReadOnlyList<VehicleIntakeMedia> media, CancellationToken ct)
    {
        var actor = RequireActor(a => a.IsAdmin || a.CanManageVehicleRecords);
        if (request.RequestId == Guid.Empty || request.ModelId == Guid.Empty || string.IsNullOrWhiteSpace(request.Plate)
            || request.Plate.Trim().Length > 32 || string.IsNullOrWhiteSpace(request.Color) || request.Color.Trim().Length > 80
            || request.Vin?.Length > 100 || request.EngineNumber?.Length > 100 || request.Notes?.Length > 5000
            || request.ManufacturingYear is <= 0
            || media.Count(x => x.Kind == "VehiclePhoto") > 10 || media.Count(x => x.Kind == "RegistrationDocument") > 1
            || media.Any(x => x.Kind is not ("VehiclePhoto" or "RegistrationDocument"))
            || media.Count(x => x.IsPrimary) != (media.Any(x => x.Kind == "VehiclePhoto") ? 1 : 0)
            || media.Any(x => x.Kind != "VehiclePhoto" && x.IsPrimary)) throw new ValidationException("vehicle.invalid");
        var plate = request.Plate.Trim();
        var normalizedPlate = VehicleIntakeValidation.NormalizePlate(plate);
        var vin = string.IsNullOrWhiteSpace(request.Vin) ? null : request.Vin.Trim();
        return await InTransactionAsync(async () =>
        {
            await SqlApplicationLock.AcquireAsync(db, "SangRental:Fleet:VehicleCreate", ct);
            await SqlApplicationLock.AcquireAsync(db, "SangRental:Fleet:Registrations", ct);
            if (await db.Set<PhysicalVehicle>().AnyAsync(v => v.Id == request.RequestId, ct))
                throw new CatalogFleetRuleException("vehicle.request_already_exists");
            var family = await (from m in db.Set<VehicleModel>() join c in db.Set<VehicleCategory>() on m.VehicleCategoryId equals c.Id
                where m.Id == request.ModelId && m.Status == "Active" && c.Status == "Active"
                select c.VehicleFamilyCode).SingleOrDefaultAsync(ct);
            if (family is null) throw new CatalogFleetRuleException("vehicle.model_unavailable");
            if (family != "Car" && request.InspectionExpiresOn is not null) throw new ValidationException("vehicle.inspection_not_applicable");
            if (await db.Set<VehicleRegistration>().AnyAsync(r => r.ValidToUtc == null && r.RegistrationJurisdictionCode == "VN" && r.NormalizedPlate == normalizedPlate, ct))
                throw new CatalogFleetRuleException("vehicle.plate_in_use");
            if (vin is not null && await db.Set<PhysicalVehicle>().AnyAsync(v => v.NormalizedVinOrChassisNumber == vin.ToUpperInvariant(), ct))
                throw new CatalogFleetRuleException("vehicle.duplicate_vin");
            var now = clock.GetUtcNow().UtcDateTime;
            var vehicle = new PhysicalVehicle { Id = request.RequestId, VehicleModelId = request.ModelId,
                AssetCode = $"XE-{request.RequestId:N}", ColorName = request.Color.Trim(), ManufacturingYear = request.ManufacturingYear,
                VinOrChassisNumber = vin, NormalizedVinOrChassisNumber = vin?.ToUpperInvariant(), EngineNumber = request.EngineNumber?.Trim(),
                InsuranceExpiresOn = request.InsuranceExpiresOn, InspectionExpiresOn = request.InspectionExpiresOn, Notes = request.Notes?.Trim(),
                RecordLifecycle = request.Ready ? "Active" : "Draft", OperationalStatus = request.Ready ? "Ready" : "PendingInspection",
                ReadyForRentAtUtc = request.Ready ? now : null, CreatedAtUtc = now, CreatedByReference = actor.Reference };
            db.Add(vehicle);
            db.Add(new VehicleRegistration { PhysicalVehicleId = vehicle.Id, RegistrationJurisdictionCode = "VN", PlateDisplay = plate,
                NormalizedPlate = normalizedPlate, ValidFromUtc = now, CreatedAtUtc = now, CreatedByReference = actor.Reference });
            foreach (var file in media) db.Add(new PhysicalVehicleMedia { PhysicalVehicleId = vehicle.Id, Kind = file.Kind,
                StorageKey = file.StorageKey, MediaType = file.MediaType, IsPrimary = file.IsPrimary, CreatedAtUtc = now, CreatedByReference = actor.Reference });
            if (request.Ready)
            {
                db.Add(new VehicleInspection { PhysicalVehicleId = vehicle.Id, InspectionTypeCode = "InitialReadiness", ResultCode = "Passed",
                    InspectedAtUtc = now, InspectorReference = actor.Reference, CreatedAtUtc = now, CreatedByReference = actor.Reference });
                db.Add(new VehicleOperationalStatusHistory { PhysicalVehicleId = vehicle.Id, NewStatus = "Ready", OccurredAtUtc = now,
                    Reason = "Initial readiness inspection passed", CorrelationId = Guid.NewGuid(), SourceCode = "CatalogFleet", CreatedAtUtc = now, CreatedByReference = actor.Reference });
            }
            AddAudit("PhysicalVehicle", vehicle.Id, request.Ready ? "CreatedReady" : "DraftCreated", actor, null);
            await db.SaveChangesAsync(ct);
            return vehicle.Id;
        }, ct);
    }
}

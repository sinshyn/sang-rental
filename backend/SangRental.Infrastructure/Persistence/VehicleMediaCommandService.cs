using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;

namespace SangRental.Infrastructure.Persistence;

public sealed partial class CatalogFleetCommandService
{
    public async Task<Guid> AddVehicleMediaAsync(Guid vehicleId, Guid requestId, string action, VehicleIntakeMedia file, byte[] version, CancellationToken ct)
    {
        var actor = RequireActor(a => a.IsAdmin || a.CanManageVehicleRecords);
        if (requestId == Guid.Empty || action is not ("primary" or "photo" or "document") || file.Kind != (action == "document" ? "RegistrationDocument" : "VehiclePhoto"))
            throw new CatalogFleetRuleException("vehicle.media_invalid");
        return await InTransactionAsync(async () =>
        {
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:Fleet:Media:{vehicleId:N}", ct);
            var vehicle = await db.Set<PhysicalVehicle>().SingleOrDefaultAsync(x => x.Id == vehicleId, ct)
                ?? throw new CatalogFleetRuleException("vehicle.not_found");
            CheckVersion(vehicle.RowVersion, version);
            if (await db.Set<PhysicalVehicleMedia>().AnyAsync(x => x.Id == requestId, ct))
                throw new CatalogFleetRuleException("vehicle.media_request_exists");
            var current = await db.Set<PhysicalVehicleMedia>().Where(x => x.PhysicalVehicleId == vehicleId && x.RetiredAtUtc == null).ToListAsync(ct);
            if (action == "photo" && !current.Any(x => x.Kind == "VehiclePhoto" && x.IsPrimary))
                throw new CatalogFleetRuleException("vehicle.primary_photo_required");
            if ((action == "photo" || action == "primary" && !current.Any(x => x.Kind == "VehiclePhoto" && x.IsPrimary)) && current.Count(x => x.Kind == "VehiclePhoto") >= 10)
                throw new CatalogFleetRuleException("vehicle.media_limit");
            var now = clock.GetUtcNow().UtcDateTime;
            foreach (var previous in current.Where(x => action == "primary" ? x.Kind == "VehiclePhoto" && x.IsPrimary : action == "document" && x.Kind == "RegistrationDocument"))
            {
                previous.RetiredAtUtc = now;
                previous.RetiredByReference = actor.Reference;
            }
            // Retire the previous primary before inserting a replacement under the filtered unique index.
            await db.SaveChangesAsync(ct);
            db.Add(new PhysicalVehicleMedia { Id = requestId, PhysicalVehicleId = vehicleId, Kind = file.Kind, StorageKey = file.StorageKey,
                MediaType = file.MediaType, IsPrimary = action == "primary", CreatedAtUtc = now, CreatedByReference = actor.Reference });
            vehicle.UpdatedAtUtc = now; vehicle.UpdatedByReference = actor.Reference;
            db.Entry(vehicle).Property(x => x.UpdatedAtUtc).IsModified = true;
            AddAudit("PhysicalVehicle", vehicleId, action == "primary" ? "PrimaryPhotoChanged" : action == "photo" ? "PhotoAdded" : "RegistrationDocumentChanged", actor, requestId.ToString());
            await db.SaveChangesAsync(ct);
            return requestId;
        }, ct);
    }

    public async Task RetireVehiclePhotoAsync(Guid vehicleId, Guid mediaId, byte[] version, CancellationToken ct)
    {
        var actor = RequireActor(a => a.IsAdmin || a.CanManageVehicleRecords);
        await InTransactionAsync(async () =>
        {
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:Fleet:Media:{vehicleId:N}", ct);
            var vehicle = await db.Set<PhysicalVehicle>().SingleOrDefaultAsync(x => x.Id == vehicleId, ct)
                ?? throw new CatalogFleetRuleException("vehicle.not_found");
            CheckVersion(vehicle.RowVersion, version);
            var media = await db.Set<PhysicalVehicleMedia>().SingleOrDefaultAsync(x => x.Id == mediaId && x.PhysicalVehicleId == vehicleId && x.Kind == "VehiclePhoto" && x.RetiredAtUtc == null, ct)
                ?? throw new CatalogFleetRuleException("vehicle.media_not_found");
            if (media.IsPrimary) throw new CatalogFleetRuleException("vehicle.media_primary_cannot_delete");
            var now = clock.GetUtcNow().UtcDateTime;
            media.RetiredAtUtc = now; media.RetiredByReference = actor.Reference;
            vehicle.UpdatedAtUtc = now; vehicle.UpdatedByReference = actor.Reference;
            db.Entry(vehicle).Property(x => x.UpdatedAtUtc).IsModified = true;
            AddAudit("PhysicalVehicle", vehicleId, "PhotoRetired", actor, mediaId.ToString());
            await db.SaveChangesAsync(ct);
            return true;
        }, ct);
    }
}

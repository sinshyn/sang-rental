using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;

namespace SangRental.Infrastructure.Persistence;

public sealed partial class CatalogFleetCommandService
{
    public async Task ChangeModelVisibilityAsync(Guid modelId, string action, byte[] expectedVersion, CancellationToken cancellationToken = default)
    {
        if (action is "hide" or "restore")
        {
            await ChangeModelStatusAsync(modelId, action == "hide" ? CatalogStatus.Paused : CatalogStatus.Active, expectedVersion, cancellationToken);
            return;
        }
        var actor = RequireActor(a => a.IsAdmin || a.CanPublishCatalog || a.CanManageModels);
        await InTransactionAsync(async () =>
        {
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:CatalogPublication:Model:{modelId}", cancellationToken);
            var model = await db.Set<VehicleModel>().SingleOrDefaultAsync(x => x.Id == modelId, cancellationToken)
                ?? throw new CatalogFleetRuleException("catalog.model_not_found");
            CheckVersion(model.RowVersion, expectedVersion);
            if (action == "feature" && model.Status == "Active") model.IsFeatured = true;
            else if (action == "unfeature" && model.Status == "Active") model.IsFeatured = false;
            else throw new CatalogFleetRuleException("catalog.invalid_visibility_transition");
            model.UpdatedAtUtc = clock.GetUtcNow().UtcDateTime;
            model.UpdatedByReference = actor.Reference;
            AddAudit("VehicleModel", modelId, $"Visibility:{action}", actor, null);
            await db.SaveChangesAsync(cancellationToken);
            return true;
        }, cancellationToken);
    }
    public async Task PublishCategoryAsync(
        Guid categoryId,
        PublishCategoryRequest request,
        byte[] expectedVersion,
        CancellationToken cancellationToken = default)
    {
        var actor = RequireActor(a => a.IsAdmin || a.CanPublishCatalog || a.CanManageCategories);
        CatalogFleetSetupService.Validate(request);
        if (!request.ConfirmApproval) throw new CatalogFleetRuleException("catalog.approval_confirmation_required");
        var safeDescription = CatalogRichText.ForStorage(request.DescriptionVi);
        if (safeDescription?.Length > 2000) throw new CatalogFleetRuleException("catalog.description_too_long");

        await InTransactionAsync(async () =>
        {
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:CatalogPublication:Category:{categoryId}", cancellationToken);
            var category = await db.Set<VehicleCategory>().SingleOrDefaultAsync(x => x.Id == categoryId, cancellationToken)
                ?? throw new CatalogFleetRuleException("catalog.category_not_found");
            CheckVersion(category.RowVersion, expectedVersion);
            if (!CatalogStatus.IsValid(category.Status))
                throw new CatalogFleetRuleException("catalog.category_not_publishable");

            var translation = await db.Set<VehicleCategoryTranslation>().SingleOrDefaultAsync(
                x => x.VehicleCategoryId == categoryId && x.Locale == "vi", cancellationToken);
            if (translation is null)
            {
                translation = new VehicleCategoryTranslation
                {
                    VehicleCategoryId = categoryId,
                    Locale = "vi",
                    Slug = category.Code
                };
                db.Add(translation);
            }

            translation.Name = request.NameVi.Trim();
            translation.Description = safeDescription;
            translation.TranslationStatus = "Reviewed";
            translation.SourceRevision = category.ContentRevision;
            translation.ReviewedByReference = actor.Reference;
            translation.ReviewedAtUtc = clock.GetUtcNow().UtcDateTime;
            category.UpdatedAtUtc = clock.GetUtcNow().UtcDateTime;
            category.UpdatedByReference = actor.Reference;
            db.Add(new CatalogFleetAuditEvent
            {
                EntityType = "VehicleCategory",
                EntityId = categoryId,
                ActionCode = "Published",
                ActorReference = actor.Reference,
                OccurredAtUtc = clock.GetUtcNow().UtcDateTime,
                CorrelationId = Guid.NewGuid(),
                Reason = request.Reason.Trim()
            });
            await db.SaveChangesAsync(cancellationToken);
            return true;
        }, cancellationToken);
    }

    public async Task PublishModelAsync(
        Guid modelId,
        PublishModelRequest request,
        byte[] expectedVersion,
        CancellationToken cancellationToken = default)
    {
        var actor = RequireActor(a => a.IsAdmin || a.CanManageModels);
        CatalogFleetSetupService.Validate(request);
        if (!request.ConfirmApproval) throw new CatalogFleetRuleException("catalog.approval_confirmation_required");
        var safeDescription = CatalogRichText.ForStorage(request.DescriptionVi);
        if (safeDescription?.Length > 10000) throw new CatalogFleetRuleException("catalog.description_too_long");

        await InTransactionAsync(async () =>
        {
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:CatalogPublication:Model:{modelId}", cancellationToken);
            var model = await db.Set<VehicleModel>().SingleOrDefaultAsync(x => x.Id == modelId, cancellationToken)
                ?? throw new CatalogFleetRuleException("catalog.model_not_found");
            CheckVersion(model.RowVersion, expectedVersion);
            if (!CatalogStatus.IsValid(model.Status))
                throw new CatalogFleetRuleException("catalog.model_not_publishable");

            var translation = await db.Set<VehicleModelTranslation>().SingleOrDefaultAsync(
                x => x.VehicleModelId == modelId && x.Locale == "vi", cancellationToken);
            var displayName = request.DisplayNameVi.Trim();
            var summary = string.IsNullOrWhiteSpace(request.SummaryVi) ? null : request.SummaryVi.Trim();
            var description = safeDescription;
            var changed = translation is null
                || translation.DisplayName != displayName
                || translation.Summary != summary
                || translation.Description != description;
            if (translation is null)
            {
                translation = new VehicleModelTranslation
                {
                    VehicleModelId = modelId,
                    Locale = "vi",
                    Slug = model.Code
                };
                db.Add(translation);
            }
            if (changed) model.ContentRevision++;
            model.IsFeatured = request.ShowOnHome;
            translation.DisplayName = displayName;
            translation.Summary = summary;
            translation.Description = description;
            translation.TranslationStatus = "Reviewed";
            translation.SourceRevision = model.ContentRevision;
            translation.ReviewedByReference = actor.Reference;
            translation.ReviewedAtUtc = clock.GetUtcNow().UtcDateTime;
            await db.SaveChangesAsync(cancellationToken);

            // Reuse the existing publication guard for parent, brand, media and verified specs.
            await PublishModelAsync(modelId, cancellationToken);
            return true;
        }, cancellationToken);
    }
}


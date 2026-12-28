using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using AngleSharp.Html.Parser;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

namespace SangRental.Api;

public static class ArticleEndpoints
{
    public sealed record ArticleCreate(Guid Id, string Title, string Content, string? Topic, string? Summary, string? SeoTitle, string? SeoDescription, Guid? CoverMediaId, bool? IsPublished);
    public sealed record OrderItem(Guid Id, string Version);
    public sealed record ArticleMove(Guid Id, int Position, OrderItem[] Items);
    public sealed record ArticleUpdate(string Title, string Content, string? Topic, string? Summary, string? SeoTitle, string? SeoDescription, string Version, Guid? CoverMediaId, bool CoverMediaSpecified, bool? IsPublished);
    public sealed record ArticlePublication(bool IsPublished, string Version);
    public sealed record ArticleDelete(string Version);
    public sealed record ArticleBulkDelete(OrderItem[] Items);

    public static void MapArticleEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/admin/articles").RequireAuthorization(AdminIdentityServices.ManageArticles);
        group.MapGet("/capabilities", () => Results.Ok(new { articleDetails = true, articleManagement = true, articleCover = true, articleDelete = true, articleBulkDelete = true, articlePublicationOnSave = true }));
        group.MapGet("/", async (SangRentalDbContext db, CancellationToken ct) =>
        {
            var rows = await db.Set<Article>().AsNoTracking().OrderBy(x => x.DisplayOrder).ThenBy(x => x.Id).ToListAsync(ct);
            return Results.Ok(rows.Select(x => new { x.Id, x.Title, x.Topic, x.DisplayOrder, x.CreatedAtUtc, x.IsPublished, x.CoverMediaId, rowVersion = Convert.ToBase64String(x.RowVersion) }));
        });
        group.MapGet("/{id:guid}", async (Guid id, SangRentalDbContext db, CancellationToken ct) =>
        {
            var article = await db.Set<Article>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct);
            if (article is null) return Results.NotFound();
            return Results.Ok(new { article.Id, article.Title, article.Slug, content = article.Content.StartsWith(CatalogRichText.Prefix, StringComparison.Ordinal) ? article.Content[CatalogRichText.Prefix.Length..] : article.Content, article.Topic, article.Summary, article.SeoTitle, article.SeoDescription, article.IsPublished, article.CoverMediaId, rowVersion = Convert.ToBase64String(article.RowVersion) });
        });
        group.MapPut("/{id:guid}", async (Guid id, ArticleUpdate request, SangRentalDbContext db, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            if (request.CoverMediaSpecified && request.CoverMediaId is { } coverId && !await db.Set<ArticleMedia>().AnyAsync(x => x.Id == coverId && x.DraftId == id && x.MediaType.StartsWith("image/"), ct)) throw new ValidationException("article.invalid_media");
            var title = request.Title?.Trim() ?? ""; var content = request.Content?.Trim() ?? "";
            var topic = request.Topic?.Trim() ?? ""; var summary = request.Summary?.Trim() ?? "";
            var seoTitle = request.SeoTitle?.Trim() ?? ""; var seoDescription = request.SeoDescription?.Trim() ?? "";
            if (title.Length is < 1 or > 200 || content.Length is < 1 or > 49992 || CreateSlug(title).Length is < 1 or > 220 || topic.Length > 200 || summary.Length > 1000 || seoTitle.Length > 200 || seoDescription.Length > 300) throw new ValidationException("article.invalid");
            var safeContent = CatalogRichText.ForStorage(content) ?? throw new ValidationException("article.invalid");
            var doc = new HtmlParser().ParseDocument(safeContent[CatalogRichText.Prefix.Length..]);
            var plain = Regex.Replace(doc.Body?.TextContent ?? "", @"\s+", " ").Trim();
            if (plain.Length == 0 && doc.QuerySelector("img,oembed,video") is null) throw new ValidationException("article.invalid");
            var mediaIds = doc.QuerySelectorAll("img[src],video[src]").Select(x => x.GetAttribute("src") ?? "").Where(x => Regex.IsMatch(x, @"\A/media/content/[a-f0-9]{32}\z", RegexOptions.CultureInvariant)).Select(x => Guid.ParseExact(x[15..], "N")).Distinct().ToArray();
            if (mediaIds.Length > 0 && await db.Set<ArticleMedia>().CountAsync(x => mediaIds.Contains(x.Id) && x.DraftId == id, ct) != mediaIds.Length) throw new ValidationException("article.invalid_media");
            await using var transaction = await db.Database.BeginTransactionAsync(ct); await LockAsync(db, ct);
            var article = await db.Set<Article>().SingleOrDefaultAsync(x => x.Id == id, ct);
            if (article is null) return Results.NotFound();
            if (Convert.ToBase64String(article.RowVersion) != request.Version) return Results.Conflict();
            if (string.IsNullOrWhiteSpace(article.Slug))
            {
                var slug = CreateSlug(title);
                if (await db.Set<Article>().AnyAsync(x => x.Id != id && x.Slug == slug, ct)) return Results.Conflict(new { code = "article.slug_duplicate" });
                article.Slug = slug;
            }
            article.Title = title; article.Content = safeContent; article.Topic = topic; article.Summary = summary;
            if (request.CoverMediaSpecified) article.CoverMediaId = request.CoverMediaId;
            if (request.IsPublished is { } isPublished && article.IsPublished != isPublished)
            {
                article.IsPublished = isPublished;
                db.Add(Audit(id, isPublished ? "Published" : "Unpublished", actor.Reference));
            }
            article.SeoTitle = seoTitle.Length == 0 ? title : seoTitle;
            var elements = StringInfo.ParseCombiningCharacters(plain);
            article.SeoDescription = seoDescription.Length > 0 ? seoDescription : elements.Length <= 155 ? plain : plain[..elements[155]].TrimEnd();
            db.Add(Audit(id, "Updated", actor.Reference)); await db.SaveChangesAsync(ct); await transaction.CommitAsync(ct);
            return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
        group.MapPut("/{id:guid}/publication", async (Guid id, ArticlePublication request, SangRentalDbContext db, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            await using var transaction = await db.Database.BeginTransactionAsync(ct); await LockAsync(db, ct);
            var article = await db.Set<Article>().SingleOrDefaultAsync(x => x.Id == id, ct);
            if (article is null) return Results.NotFound();
            if (Convert.ToBase64String(article.RowVersion) != request.Version) return Results.Conflict();
            if (request.IsPublished && string.IsNullOrWhiteSpace(article.Slug)) throw new ValidationException("article.invalid");
            if (article.IsPublished != request.IsPublished) { article.IsPublished = request.IsPublished; db.Add(Audit(id, request.IsPublished ? "Published" : "Unpublished", actor.Reference)); await db.SaveChangesAsync(ct); }
            await transaction.CommitAsync(ct); return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
        group.MapDelete("/{id:guid}", async (Guid id, [FromBody] ArticleDelete request, SangRentalDbContext db, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            await using var transaction = await db.Database.BeginTransactionAsync(ct); await LockAsync(db, ct);
            var article = await db.Set<Article>().SingleOrDefaultAsync(x => x.Id == id, ct);
            if (article is null) { await transaction.CommitAsync(ct); return Results.NoContent(); }
            if (Convert.ToBase64String(article.RowVersion) != request.Version) return Results.Conflict();
            var media = await db.Set<ArticleMedia>().Where(x => x.DraftId == id).ToListAsync(ct);
            db.Remove(article); db.Add(Audit(id, "Deleted", actor.Reference));
            await db.SaveChangesAsync(ct);
            db.RemoveRange(media); await db.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct); return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
        group.MapPost("/bulk-delete", async (ArticleBulkDelete request, SangRentalDbContext db, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            if (request.Items is null || request.Items.Length is < 1 or > 100 || request.Items.Any(x => x is null || x.Id == Guid.Empty || string.IsNullOrWhiteSpace(x.Version) || x.Version.Length > 64)
                || request.Items.Select(x => x.Id).Distinct().Count() != request.Items.Length) throw new ValidationException("article.invalid_delete");
            await using var transaction = await db.Database.BeginTransactionAsync(ct); await LockAsync(db, ct);
            var ids = request.Items.Select(x => x.Id).ToArray();
            var rows = await db.Set<Article>().Where(x => ids.Contains(x.Id)).ToListAsync(ct);
            if (rows.Count == 0) { await transaction.CommitAsync(ct); return Results.NoContent(); }
            if (rows.Count != ids.Length) return Results.Conflict();
            var versions = request.Items.ToDictionary(x => x.Id, x => x.Version);
            if (rows.Any(x => Convert.ToBase64String(x.RowVersion) != versions[x.Id])) return Results.Conflict();
            var media = await db.Set<ArticleMedia>().Where(x => ids.Contains(x.DraftId)).ToListAsync(ct);
            db.RemoveRange(rows);
            foreach (var row in rows) db.Add(Audit(row.Id, "Deleted", actor.Reference));
            await db.SaveChangesAsync(ct);
            db.RemoveRange(media); await db.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct); return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
        app.MapGet("/api/articles", async (SangRentalDbContext db, CancellationToken ct) =>
        {
            var rows = await db.Set<Article>().AsNoTracking().Where(x => x.IsPublished && x.Slug != null).OrderBy(x => x.DisplayOrder)
                .Select(x => new { x.Title, x.Slug, x.Summary, x.Topic, x.CoverMediaId,
                    PublishedAtUtc = db.Set<CatalogFleetAuditEvent>().Where(a => a.EntityType == "Article" && a.EntityId == x.Id && a.ActionCode == "Published").Max(a => (DateTime?)a.OccurredAtUtc) })
                .Take(12).ToListAsync(ct);
            return Results.Ok(rows.Select(x => new { x.Title, x.Slug, x.Summary, x.Topic, x.CoverMediaId,
                PublishedAtUtc = x.PublishedAtUtc.HasValue ? DateTime.SpecifyKind(x.PublishedAtUtc.Value, DateTimeKind.Utc) : (DateTime?)null }));
        }).AllowAnonymous();
        app.MapGet("/api/articles/{slug}", async (string slug, SangRentalDbContext db, CancellationToken ct) =>
        {
            var article = await db.Set<Article>().AsNoTracking().SingleOrDefaultAsync(x => x.IsPublished && x.Slug == slug, ct);
            if (article is null) return Results.NotFound();
            var content = article.Content.StartsWith(CatalogRichText.Prefix, StringComparison.Ordinal)
                ? CatalogRichText.ForPublic(article.Content)![CatalogRichText.Prefix.Length..]
                : System.Net.WebUtility.HtmlEncode(article.Content);
            var publishedAt = await db.Set<CatalogFleetAuditEvent>().AsNoTracking()
                .Where(a => a.EntityType == "Article" && a.EntityId == article.Id && a.ActionCode == "Published")
                .MaxAsync(a => (DateTime?)a.OccurredAtUtc, ct);
            return Results.Ok(new { article.Title, article.Slug, article.Topic, article.SeoTitle, article.SeoDescription, content,
                PublishedAtUtc = publishedAt.HasValue ? DateTime.SpecifyKind(publishedAt.Value, DateTimeKind.Utc) : (DateTime?)null });
        }).AllowAnonymous();
        group.MapPost("/", async (ArticleCreate request, SangRentalDbContext db, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var title = request.Title?.Trim() ?? "";
            var content = request.Content?.Trim() ?? "";
            var topic = request.Topic?.Trim() ?? "";
            var summary = request.Summary?.Trim() ?? "";
            var seoTitle = request.SeoTitle?.Trim() ?? "";
            var seoDescription = request.SeoDescription?.Trim() ?? "";
            var slug = CreateSlug(title);
            if (request.Id == Guid.Empty || title.Length is < 1 or > 200 || content.Length is < 1 or > 49992
                || slug.Length is < 1 or > 220 || topic.Length > 200 || summary.Length > 1000 || seoTitle.Length > 200 || seoDescription.Length > 300)
                throw new ValidationException("article.invalid");
            var safeContent = CatalogRichText.ForStorage(content) ?? throw new ValidationException("article.invalid");
            var plain = Regex.Replace(new HtmlParser().ParseDocument(safeContent[CatalogRichText.Prefix.Length..]).Body?.TextContent ?? "", @"\s+", " ").Trim();
            if (plain.Length == 0 && !safeContent.Contains("<img", StringComparison.OrdinalIgnoreCase)
                && !safeContent.Contains("<oembed", StringComparison.OrdinalIgnoreCase)
                && !safeContent.Contains("<video", StringComparison.OrdinalIgnoreCase)) throw new ValidationException("article.invalid");
            if (seoTitle.Length == 0) seoTitle = title;
            if (seoDescription.Length == 0)
            {
                var elements = StringInfo.ParseCombiningCharacters(plain);
                seoDescription = elements.Length <= 155 ? plain : plain[..elements[155]].TrimEnd();
            }
            var actor = actors.GetRequiredActor();
            if (request.CoverMediaId is { } coverId && !await db.Set<ArticleMedia>().AnyAsync(x => x.Id == coverId && x.DraftId == request.Id && x.CreatedByReference == actor.Reference && x.MediaType.StartsWith("image/"), ct)) throw new ValidationException("article.invalid_media");
            var contentDocument = new HtmlParser().ParseDocument(safeContent[CatalogRichText.Prefix.Length..]);
            var localMediaIds = contentDocument.QuerySelectorAll("img[src],video[src]")
                .Select(x => x.GetAttribute("src") ?? "")
                .Where(x => Regex.IsMatch(x, @"\A/media/content/[a-f0-9]{32}\z", RegexOptions.CultureInvariant))
                .Select(x => Guid.ParseExact(x[15..], "N")).Distinct().ToArray();
            if (localMediaIds.Length > 0 && await db.Set<ArticleMedia>().CountAsync(x => localMediaIds.Contains(x.Id)
                && x.DraftId == request.Id && x.CreatedByReference == actor.Reference, ct) != localMediaIds.Length)
                throw new ValidationException("article.invalid_media");
            await using var transaction = await db.Database.BeginTransactionAsync(ct);
            await LockAsync(db, ct);
            var existing = await db.Set<Article>().SingleOrDefaultAsync(x => x.Id == request.Id, ct);
            if (existing is not null)
            {
                if (existing.Title != title || existing.Content != safeContent || existing.Slug != slug || existing.Topic != topic
                    || existing.Summary != summary || existing.SeoTitle != seoTitle || existing.SeoDescription != seoDescription
                    || existing.CreatedByReference != actor.Reference || existing.CoverMediaId != request.CoverMediaId || existing.IsPublished != (request.IsPublished == true))
                    return Results.Conflict();
                await transaction.CommitAsync(ct);
                return Results.NoContent();
            }
            var last = await db.Set<Article>().MaxAsync(x => (int?)x.DisplayOrder, ct) ?? 0;
            if (last == int.MaxValue) throw new ValidationException("article.order_limit");
            if (await db.Set<Article>().AnyAsync(x => x.Slug == slug, ct)) return Results.Conflict(new { code = "article.slug_duplicate" });
            db.Add(new Article { Id = request.Id, Title = title, Content = safeContent, Slug = slug, Topic = topic, Summary = summary, SeoTitle = seoTitle, SeoDescription = seoDescription, CoverMediaId = request.CoverMediaId, IsPublished = request.IsPublished == true, DisplayOrder = last + 1, CreatedAtUtc = DateTime.UtcNow, CreatedByReference = actor.Reference });
            db.Add(Audit(request.Id, "Created", actor.Reference));
            if (request.IsPublished == true) db.Add(Audit(request.Id, "Published", actor.Reference));
            await db.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
            return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
        group.MapPut("/order", async (ArticleMove request, SangRentalDbContext db, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            if (request.Items is null || request.Items.Length == 0 || request.Items.Length > 10000 || request.Items.Any(x => x is null))
                throw new ValidationException("article.invalid_order");
            await using var transaction = await db.Database.BeginTransactionAsync(ct);
            await LockAsync(db, ct);
            var rows = await db.Set<Article>().OrderBy(x => x.DisplayOrder).ThenBy(x => x.Id).ToListAsync(ct);
            if (request.Items.Length != rows.Count || request.Position < 1 || request.Position > rows.Count) return Results.Conflict();
            for (var i = 0; i < rows.Count; i++)
                if (rows[i].Id != request.Items[i].Id || Convert.ToBase64String(rows[i].RowVersion) != request.Items[i].Version)
                    return Results.Conflict();
            var from = rows.FindIndex(x => x.Id == request.Id);
            if (from < 0) return Results.Conflict();
            var article = rows[from]; rows.RemoveAt(from); rows.Insert(request.Position - 1, article);
            for (var i = 0; i < rows.Count; i++) rows[i].DisplayOrder = i + 1;
            db.Add(Audit(article.Id, "Reordered", actor.Reference));
            await db.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
            return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
    }

    private static CatalogFleetAuditEvent Audit(Guid id, string action, string actor) => new()
    {
        EntityType = "Article", EntityId = id, ActionCode = action, ActorReference = actor,
        OccurredAtUtc = DateTime.UtcNow, CorrelationId = Guid.NewGuid()
    };

    public static string CreateSlug(string value)
    {
        var normalized = value.ToLowerInvariant().Replace('đ', 'd').Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder();
        foreach (var c in normalized)
            if (CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark)
                builder.Append(c);
        return Regex.Replace(builder.ToString(), "[^a-z0-9]+", "-").Trim('-');
    }

    private static async Task LockAsync(SangRentalDbContext db, CancellationToken ct)
    {
        using var command = db.Database.GetDbConnection().CreateCommand();
        command.Transaction = db.Database.CurrentTransaction!.GetDbTransaction();
        command.CommandText = "DECLARE @result int; EXEC @result = sp_getapplock @Resource = 'SangRental:Articles', @LockMode = 'Exclusive', @LockOwner = 'Transaction', @LockTimeout = 5000; SELECT @result;";
        if (await command.ExecuteScalarAsync(ct) is not int result || result < 0) throw new InvalidOperationException("Article lock unavailable.");
    }
}

using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using SangRental.Application.CatalogFleet;
using SangRental.Application.Media;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Media;
using SangRental.Infrastructure.Persistence;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyBookingDocumentSqlAsync(DbContextOptions<SangRentalDbContext> options, Guid bookingId)
    {
        var directory = Path.GetFullPath("artifacts/booking-document-tests/" + Guid.NewGuid().ToString("N"));
        var settings = Options.Create(new MediaOptions { RootPath = directory });
        var storage = new LocalMediaStorage(settings, new MediaEnvironment(), new EphemeralDataProtectionProvider(), TimeProvider.System);
        var processor = new ImageProcessingService(settings);
        var image = await processor.PrepareAsync(new MemoryStream(TestImage()), "synthetic.png", MediaPurpose.IdentityDocument);
        var license = await processor.PrepareAsync(new MemoryStream(TestImage()), "synthetic.png", MediaPurpose.DrivingLicense);
        try
        {
            async Task Upload(PreparedMedia content)
            {
                await using var db = new SangRentalDbContext(options);
                await new BookingDocumentUploadService(db, storage, TimeProvider.System).StoreAsync(bookingId, content, CancellationToken.None);
            }
            await Task.WhenAll(Upload(image), Upload(image));
            await Upload(license);
            await using (var verify = new SangRentalDbContext(options))
            {
                var documents = await verify.Set<BookingDocument>().AsNoTracking().Where(x => x.BookingId == bookingId).ToListAsync();
                Check(documents.Count == 2 && documents.All(x => x.IsStored) && documents.Select(x => x.Kind).Distinct().Count() == 2, "Both document types are stored once");
                foreach (var document in documents)
                    Check((await storage.ReadPrivateOriginalAsync(document.StorageKey)).SequenceEqual(image.Bytes), "Attached document retains its original bytes");
            }
            await ExpectAsync<CatalogFleetRuleException>(() => Upload(image with { Bytes = [1, 2, 3] }));
            await using (var before = new SangRentalDbContext(options))
                Check(!await new BookingDocumentRetentionService(before, storage, TimeProvider.System).DeleteOneDueAsync(CancellationToken.None, bookingId), "Document is not deleted before hold retention date");
            var future = new BookingTestClock(DateTimeOffset.UtcNow.AddDays(61));
            await using (var expired = new SangRentalDbContext(options))
            {
                var retention = new BookingDocumentRetentionService(expired, storage, future);
                Check(await retention.DeleteOneDueAsync(CancellationToken.None, bookingId), "Expired identity document is deleted after 60 days");
                Check(await retention.DeleteOneDueAsync(CancellationToken.None, bookingId), "Expired license is deleted after 60 days");
                Check(!await retention.DeleteOneDueAsync(CancellationToken.None, bookingId), "Repeated deletion is idempotent");
            }
            await using (var verify = new SangRentalDbContext(options))
            {
                var documents = await verify.Set<BookingDocument>().AsNoTracking().Where(x => x.BookingId == bookingId).ToListAsync();
                Check(documents.Count == 2, "Both document records remain auditable");
                foreach (var document in documents)
                {
                    Check(document.DeletedAtUtc is not null && document.DeleteAfterUtc is not null && document.DeletedAtUtc >= document.DeleteAfterUtc,
                        "Deletion records the required retention deadline");
                    await ExpectAsync<FileNotFoundException>(() => storage.ReadPrivateOriginalAsync(document.StorageKey));
                }
            }
            Console.WriteLine("PASS booking document upload, conflict and expiry SQL checks.");
        }
        finally
        {
            await using var db = new SangRentalDbContext(options);
            var keys = await db.Set<BookingDocument>().AsNoTracking().Where(x => x.BookingId == bookingId).Select(x => x.StorageKey).ToListAsync();
            foreach (var key in keys) await storage.DeletePrivateCustomerDocumentAsync(key);
            await db.Set<BookingDocument>().Where(x => x.BookingId == bookingId).ExecuteDeleteAsync();
            Check(!await db.Set<BookingDocument>().AnyAsync(x => x.BookingId == bookingId), "Synthetic document fixture cleanup");
        }
    }
}

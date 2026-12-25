using System.ComponentModel.DataAnnotations;
using System.Data;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;

namespace SangRental.Api;

public static class InquiryEndpoints
{
    public sealed record CreateInquiry(Guid Id, string? CustomerName, string? Phone, string? VehicleInterest, string? PickupLocation, string? Note);

    public static void MapInquiryEndpoints(this WebApplication app)
    {
        app.MapPost("/api/inquiries", async (CreateInquiry request, SangRentalDbContext db, HttpContext context, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            string Clean(string? input, int max)
            {
                var value = input?.Trim() ?? "";
                if (value.Length > max || value.Any(c => char.IsControl(c) && c is not ('\r' or '\n' or '\t'))) throw new ValidationException();
                return value;
            }
            var name = Clean(request.CustomerName, 150); var phone = Clean(request.Phone, 30);
            var vehicle = Clean(request.VehicleInterest, 200); var pickup = Clean(request.PickupLocation, 500); var note = Clean(request.Note, 1000);
            if (request.Id == Guid.Empty || name.Length < 2 || !Regex.IsMatch(phone, @"\A\+?[0-9 ()-]{8,25}\z", RegexOptions.CultureInvariant) || phone.Count(char.IsDigit) < 8) throw new ValidationException();
            await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            var existing = await db.Set<Inquiry>().SingleOrDefaultAsync(x => x.Id == request.Id, ct);
            if (existing is not null)
                return existing.CustomerName == name && existing.Phone == phone && existing.VehicleInterest == vehicle && existing.PickupLocation == pickup && existing.Note == note ? Results.NoContent() : Results.Conflict();
            db.Add(new Inquiry { Id = request.Id, CustomerName = name, Phone = phone, VehicleInterest = vehicle, PickupLocation = pickup, Note = note, CreatedAtUtc = DateTime.UtcNow });
            await db.SaveChangesAsync(ct); await transaction.CommitAsync(ct);
            return Results.NoContent();
        }).AllowAnonymous().RequireRateLimiting("inquiries");

        app.MapGet("/api/admin/inquiries", async (int? page, int? pageSize, SangRentalDbContext db, HttpContext context, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var p = page ?? 1; var size = pageSize ?? 15;
            if (p is < 1 or > 100000 || size is not (15 or 25 or 50 or 100)) return Results.BadRequest();
            var rows = await db.Set<Inquiry>().AsNoTracking().OrderByDescending(x => x.CreatedAtUtc).ThenByDescending(x => x.Id)
                .Skip((p - 1) * size).Take(size + 1).ToListAsync(ct);
            return Results.Ok(new { items = rows.Take(size), hasNext = rows.Count > size });
        }).RequireAuthorization(SangRental.Infrastructure.Security.AdminIdentityServices.ViewInquiries);
    }
}

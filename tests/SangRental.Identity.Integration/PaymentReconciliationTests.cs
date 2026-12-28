using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Encodings.Web;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using SangRental.Domain.Pricing;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyPaymentReconciliationAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected host");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        var id = Random.Shared.NextInt64(1_000_000_000_000, long.MaxValue - 10);
        await using (var db = new SangRentalDbContext(options))
        {
            if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Pending migrations");
            db.Add(new SePayTransaction { Id = id, Amount = 123456, Disposition = "Reconcile", ReconciliationReason = "unknown_reference", ReceivedAtUtc = DateTime.UtcNow });
            await db.SaveChangesAsync();
        }
        try
        {
            await using var baseFactory = CreateFactory(connection.ConnectionString);
            await using var adminFactory = baseFactory.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
                services.AddAuthentication(options => { options.DefaultAuthenticateScheme = "ReconcileAdmin"; options.DefaultChallengeScheme = "ReconcileAdmin"; })
                    .AddScheme<AuthenticationSchemeOptions, ReconciliationAdminHandler>("ReconcileAdmin", _ => { })));
            await using var staffFactory = baseFactory.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
                services.AddAuthentication(options => { options.DefaultAuthenticateScheme = "ReconcileStaff"; options.DefaultChallengeScheme = "ReconcileStaff"; })
                    .AddScheme<AuthenticationSchemeOptions, BookingStaffTestHandler>("ReconcileStaff", _ => { })));
            using var admin = Client(adminFactory); using var second = Client(adminFactory); using var anonymous = Client(baseFactory); using var staff = Client(staffFactory);
            var path = $"/api/admin/payment-reconciliations/{id}/history";
            var first = new { requestId = Guid.NewGuid(), expectedSequence = 0, status = "InProgress", note = "Synthetic investigation" };
            using var denied = await SendAsync(anonymous, HttpMethod.Post, path, first);
            Check(denied.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous write denied");
            using var staffDenied = await SendAsync(staff, HttpMethod.Post, path, first);
            Check(staffDenied.StatusCode == HttpStatusCode.Forbidden, "Staff write denied");
            using var noCsrf = await admin.PostAsJsonAsync(path, first);
            Check(noCsrf.StatusCode == HttpStatusCode.BadRequest, "Missing CSRF rejected");
            var competing = new { requestId = Guid.NewGuid(), expectedSequence = 0, status = "Handled", note = "Synthetic result" };
            var responses = await Task.WhenAll(SendAsync(admin, HttpMethod.Post, path, first), SendAsync(second, HttpMethod.Post, path, competing));
            Check(responses.Count(x => x.StatusCode == HttpStatusCode.NoContent) == 1 && responses.Count(x => x.StatusCode == HttpStatusCode.Conflict) == 1,
                "Concurrent updates cannot overwrite each other");
            var firstWon = responses[0].StatusCode == HttpStatusCode.NoContent;
            foreach (var response in responses) response.Dispose();
            using var replay = firstWon ? await SendAsync(admin, HttpMethod.Post, path, first) : await SendAsync(admin, HttpMethod.Post, path, competing);
            Check(replay.StatusCode == HttpStatusCode.NoContent, "Retry is idempotent");
            var reusedId = firstWon ? first.requestId : competing.requestId;
            using var mismatchedReplay = await SendAsync(admin, HttpMethod.Post, path, new { requestId = reusedId, expectedSequence = 0, status = "InProgress", note = "Different content" });
            Check(mismatchedReplay.StatusCode == HttpStatusCode.Conflict, "Reusing a request ID with different content is rejected");
            var history = await admin.GetFromJsonAsync<JsonElement>(path);
            Check(history.GetArrayLength() == 1 && history[0].GetProperty("sequence").GetInt32() == 1, "One immutable audit event exists");
            var list = await admin.GetFromJsonAsync<JsonElement>("/api/admin/payment-reconciliations?page=1&pageSize=15");
            var listed = list.GetProperty("items").EnumerateArray().Single(x => x.GetProperty("id").GetString() == id.ToString());
            Check(listed.GetProperty("sequence").GetInt32() == 1 && listed.GetProperty("status").GetString() == (firstWon ? "InProgress" : "Handled"),
                "List displays latest handling state");
            var next = new { requestId = Guid.NewGuid(), expectedSequence = 1, status = firstWon ? "Handled" : "Reopened", note = "Synthetic next step" };
            using var nextResponse = await SendAsync(admin, HttpMethod.Post, path, next);
            Check(nextResponse.StatusCode == HttpStatusCode.NoContent, "Valid next transition recorded");
            await using var verify = new SangRentalDbContext(options);
            var original = await verify.Set<SePayTransaction>().SingleAsync(x => x.Id == id);
            Check(original.Disposition == "Reconcile" && original.BookingId is null && original.Amount == 123456,
                "Administrative handling does not modify financial record");
            Check(await verify.Set<PaymentReconciliationEvent>().CountAsync(x => x.TransactionId == id) == 2, "Both steps are retained");
            var audit = await verify.Set<PaymentReconciliationEvent>().FirstAsync(x => x.TransactionId == id);
            audit.Note = "tamper";
            await ExpectAsync<InvalidOperationException>(() => verify.SaveChangesAsync());
            await using var grantedFactory = baseFactory.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
                services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "ReconcilePage"; o.DefaultChallengeScheme = "ReconcilePage"; })
                    .AddScheme<AuthenticationSchemeOptions, PageGuardHandler>("ReconcilePage", _ => { })));
            using var grantedStaff = Client(grantedFactory); using var grantedManager = Client(grantedFactory);
            grantedStaff.DefaultRequestHeaders.Add("X-Test-Role", "Staff"); grantedStaff.DefaultRequestHeaders.Add("X-Test-Permission", AdminIdentityServices.ManageReconciliations);
            grantedManager.DefaultRequestHeaders.Add("X-Test-Role", "Manager"); grantedManager.DefaultRequestHeaders.Add("X-Test-Permission", AdminIdentityServices.ManageReconciliations);
            var third = new { requestId = Guid.NewGuid(), expectedSequence = 2, status = firstWon ? "Reopened" : "InProgress", note = "Synthetic granted page" };
            var rival = new { requestId = Guid.NewGuid(), expectedSequence = 2, status = firstWon ? "Reopened" : "Handled", note = "Synthetic competing page" };
            var pageResponses = await Task.WhenAll(SendAsync(grantedStaff, HttpMethod.Post, path, third), SendAsync(grantedManager, HttpMethod.Post, path, rival));
            Check(pageResponses.Count(x => x.StatusCode == HttpStatusCode.NoContent) == 1 && pageResponses.Count(x => x.StatusCode == HttpStatusCode.Conflict) == 1, "Granted staff and manager concurrent updates serialize");
            var staffWon = pageResponses[0].StatusCode == HttpStatusCode.NoContent;
            var pageWinner = staffWon ? third : rival;
            foreach (var response in pageResponses) response.Dispose();
            using var pageReplay = await SendAsync(staffWon ? grantedStaff : grantedManager, HttpMethod.Post, path, pageWinner);
            Check(pageReplay.StatusCode == HttpStatusCode.NoContent, "Granted page request replay remains idempotent");
            using var otherActorReplay = await SendAsync(staffWon ? grantedManager : grantedStaff, HttpMethod.Post, path, pageWinner);
            Check(otherActorReplay.StatusCode == HttpStatusCode.Conflict, "A different actor cannot replay another user's request");
            Check(await verify.Set<PaymentReconciliationEvent>().AsNoTracking().CountAsync(x => x.TransactionId == id) == 3, "Granted page adds exactly one audited event");
            Console.WriteLine("PASS payment reconciliation HTTP and SQL checks.");
        }
        finally
        {
            await using var db = new SangRentalDbContext(options);
            await db.Set<PaymentReconciliationEvent>().Where(x => x.TransactionId == id).ExecuteDeleteAsync();
            await db.Set<SePayTransaction>().Where(x => x.Id == id && x.BookingId == null && x.Amount == 123456 && x.ReconciliationReason == "unknown_reference").ExecuteDeleteAsync();
            if (await db.Set<PaymentReconciliationEvent>().AnyAsync(x => x.TransactionId == id) || await db.Set<SePayTransaction>().AnyAsync(x => x.Id == id))
                throw new InvalidOperationException("Synthetic fixture cleanup failed");
            Console.WriteLine("PASS synthetic reconciliation cleanup verified.");
        }
    }

    private sealed class ReconciliationAdminHandler(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
        : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync()
        {
            var identity = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, "c598b60f-5bf0-4e14-9aa8-ecf7b4104167"), new Claim(ClaimTypes.Role, "Admin")], Scheme.Name);
            return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identity), Scheme.Name)));
        }
    }
}

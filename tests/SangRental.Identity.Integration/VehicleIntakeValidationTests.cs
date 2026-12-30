using System.ComponentModel.DataAnnotations;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyVehicleIntakeValidationAsync()
    {
        await using var db = new SangRentalDbContext(new DbContextOptionsBuilder<SangRentalDbContext>()
            .UseSqlServer("Server=127.0.0.1;Database=NeverConnect;Integrated Security=true;TrustServerCertificate=true").Options);
        var request = new VehicleIntakeRequest(Guid.NewGuid(), Guid.NewGuid(), "43A12345", "Black", null, null, null, null, null, null, false);
        var admin = new CatalogFleetCommandService(db, new IntakeActor(true), TimeProvider.System);
        var denied = new CatalogFleetCommandService(db, new IntakeActor(false), TimeProvider.System);
        await ExpectAsync<UnauthorizedAccessException>(() => denied.CreateVehicleIntakeAsync(request, [], default));
        await ExpectAsync<UnauthorizedAccessException>(() => denied.AddVehicleMediaAsync(Guid.NewGuid(), Guid.NewGuid(), "photo", new("VehiclePhoto", "private/test", "image/png", false), new byte[8], default));
        await ExpectAsync<UnauthorizedAccessException>(() => denied.RetireVehicleMediaAsync(Guid.NewGuid(), Guid.NewGuid(), new byte[8], default));
        await ExpectAsync<ValidationException>(() => admin.CreateVehicleIntakeAsync(request with { Plate = "!!!" }, [], default));
        Check(VehicleIntakeValidation.NormalizePlate(" 43-a 123.45 ") == "43A12345", "Plate lookup uses intake normalization");
        await ExpectAsync<ValidationException>(() => admin.CreateVehicleIntakeAsync(request with { Color = " " }, [], default));
        await ExpectAsync<ValidationException>(() => admin.CreateVehicleIntakeAsync(request with { RequestId = Guid.Empty }, [], default));
        await ExpectAsync<ValidationException>(() => admin.CreateVehicleIntakeAsync(request, [new("RegistrationDocument", "private/key", "image/png", true)], default));
        await ExpectAsync<ValidationException>(() => admin.CreateVehicleIntakeAsync(request, Enumerable.Range(0, 11).Select(i => new VehicleIntakeMedia("VehiclePhoto", $"private/{i}", "image/png", i == 0)).ToArray(), default));
        await using var factory = CreateFactory("Server=127.0.0.1;Database=NeverConnect;Integrated Security=true;TrustServerCertificate=true");
        using var anonymous = Client(factory);
        Status(await anonymous.PostAsync("/api/admin/fleet/intake/vehicles", new MultipartFormDataContent()), HttpStatusCode.Unauthorized, "Anonymous intake denied");
        Status(await anonymous.PostAsJsonAsync("/api/admin/fleet/intake/vehicles/check-duplicate", new { kind = "plate", value = "43A12345" }), HttpStatusCode.Unauthorized, "Anonymous duplicate lookup denied");
        Status(await anonymous.GetAsync($"/api/admin/fleet/intake/vehicles/{Guid.NewGuid()}/media/{Guid.NewGuid()}"), HttpStatusCode.Unauthorized, "Anonymous private media denied");
        Status(await anonymous.PostAsync($"/api/admin/fleet/intake/vehicles/{Guid.NewGuid()}/media/primary", new MultipartFormDataContent()), HttpStatusCode.Unauthorized, "Anonymous media upload denied");
        Status(await anonymous.DeleteAsync($"/api/admin/fleet/intake/vehicles/{Guid.NewGuid()}/media/{Guid.NewGuid()}"), HttpStatusCode.Unauthorized, "Anonymous media deletion denied");
        Console.WriteLine("PASS: vehicle intake authorization and input validation (no SQL).");
    }

    private sealed class IntakeActor(bool admin) : ICatalogFleetActorSource
    {
        public CatalogFleetActor GetRequiredActor() => new("test", admin, admin, admin, admin);
    }

    private static async Task VerifyVehicleIntakeSqlAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource == "localhost,1436") connection.DataSource = "tcp:127.0.0.1,1436";
        if (connection.DataSource is not ("tcp:127.0.0.1,1436" or "127.0.0.1,1436")) throw new InvalidOperationException("Unexpected test database host");
        connection.InitialCatalog = LocalTestDatabaseConfiguration.DatabaseName;
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        await using (var db = new SangRentalDbContext(options))
            if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Test database has pending migrations");
        var suffix = Guid.NewGuid().ToString("N")[..12];
        var password = "Sang!9a" + Guid.NewGuid().ToString("N");
        var adminName = "intakeadmin-" + suffix;
        var staffName = "intakestaff-" + suffix;
        await using var factory = CreateFactory(connection.ConnectionString);
        using (var scope = factory.Services.CreateScope())
        {
            var users = scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>();
            var roles = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();
            foreach (var role in new[] { "Admin", "Staff" }) if (!await roles.RoleExistsAsync(role)) Success(await roles.CreateAsync(new IdentityRole<Guid>(role) { Id = Guid.NewGuid() }));
            await CreateUserAsync(users, adminName, password, "Admin");
            await CreateUserAsync(users, staffName, password, "Staff");
        }
        using var admin = Client(factory); using var staff = Client(factory); using var anonymous = Client(factory);
        Status(await LoginAsync(admin, adminName, password), HttpStatusCode.NoContent, "Intake admin login");
        Status(await LoginAsync(staff, staffName, password), HttpStatusCode.NoContent, "Intake staff login");
        var category = await CreateAsync(admin, "/api/admin/catalog/categories", new { vehicleFamilyCode = "Motorcycle", nameVi = "Intake " + suffix, isActive = true });
        var brand = await CreateAsync(admin, "/api/admin/catalog/brands", new { displayName = "Intake brand " + suffix });
        var model = await CreateAsync(admin, "/api/admin/catalog/models", new { categoryId = category, brandId = brand, code = "intake-" + suffix, commercialName = "Intake model", isActive = true });
        var id = Guid.NewGuid();
        var payload = new VehicleIntakeRequest(id, model, "43A" + suffix, "Black", 2025, "VIN" + suffix, "ENGINE", new DateOnly(2028, 1, 1), null, "Test", true);
        async Task<HttpResponseMessage> CheckDuplicate(HttpClient client, string kind, string value, bool withCsrf = true)
        {
            using var message = new HttpRequestMessage(HttpMethod.Post, "/api/admin/fleet/intake/vehicles/check-duplicate");
            if (withCsrf) { var token = await client.GetFromJsonAsync<JsonElement>("/auth/csrf"); message.Headers.Add("X-CSRF-TOKEN", token.GetProperty("requestToken").GetString()); }
            message.Content = JsonContent.Create(new { kind, value });
            return await client.SendAsync(message);
        }
        Status(await CheckDuplicate(staff, "plate", payload.Plate), HttpStatusCode.Forbidden, "Staff duplicate lookup denied");
        Status(await CheckDuplicate(admin, "plate", payload.Plate, false), HttpStatusCode.BadRequest, "Duplicate lookup requires CSRF");
        async Task<HttpResponseMessage> Submit(HttpClient client, VehicleIntakeRequest body, bool withCsrf = true)
        {
            using var message = new HttpRequestMessage(HttpMethod.Post, "/api/admin/fleet/intake/vehicles");
            if (withCsrf) { var token = await client.GetFromJsonAsync<JsonElement>("/auth/csrf"); message.Headers.Add("X-CSRF-TOKEN", token.GetProperty("requestToken").GetString()); }
            var form = new MultipartFormDataContent();
            form.Add(new StringContent(JsonSerializer.Serialize(body, JsonSerializerOptions.Web)), "data");
            form.Add(new ByteArrayContent(TestImage()), "photo", "vehicle.png");
            form.Add(new ByteArrayContent(TestImage()), "document", "registration.png");
            message.Content = form;
            return await client.SendAsync(message);
        }
        async Task<HttpResponseMessage> SubmitInvalidFile(string field, string name, byte[] bytes)
        {
            using var message = new HttpRequestMessage(HttpMethod.Post, "/api/admin/fleet/intake/vehicles");
            var token = await admin.GetFromJsonAsync<JsonElement>("/auth/csrf"); message.Headers.Add("X-CSRF-TOKEN", token.GetProperty("requestToken").GetString());
            var form = new MultipartFormDataContent();
            form.Add(new StringContent(JsonSerializer.Serialize(payload, JsonSerializerOptions.Web)), "data");
            form.Add(new ByteArrayContent(bytes), field, name); message.Content = form;
            return await admin.SendAsync(message);
        }
        using (var invalidImage = await SubmitInvalidFile("photo", "invalid.jpg", [1, 2, 3]))
        {
            Status(invalidImage, HttpStatusCode.BadRequest, "Invalid image rejected");
            var problem = await invalidImage.Content.ReadFromJsonAsync<JsonElement>();
            Check(problem.GetProperty("code").GetString() == "media.invalid_image" && problem.GetProperty("field").GetString() == "photo" && problem.GetProperty("index").GetInt32() == 1, "Invalid image reports photo position without filename");
        }
        Status(await Submit(staff, payload), HttpStatusCode.Forbidden, "Staff intake denied");
        Status(await Submit(admin, payload, false), HttpStatusCode.BadRequest, "Intake CSRF required");
        var results = await Task.WhenAll(Submit(admin, payload), Submit(admin, payload));
        Check(results.Count(x => x.StatusCode == HttpStatusCode.Created) == 1 && results.Count(x => x.StatusCode == HttpStatusCode.Conflict) == 1, "Concurrent request creates exactly one vehicle");
        using (var plateCheck = await CheckDuplicate(admin, "plate", "43-a " + suffix.ToUpperInvariant()))
        { Status(plateCheck, HttpStatusCode.OK, "Duplicate plate lookup succeeds"); Check((await plateCheck.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("duplicate").GetBoolean(), "Plate lookup recognizes normalized plate"); }
        using (var vinCheck = await CheckDuplicate(admin, "vin", payload.Vin!.ToLowerInvariant()))
        { Status(vinCheck, HttpStatusCode.OK, "Duplicate VIN lookup succeeds"); Check((await vinCheck.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("duplicate").GetBoolean(), "VIN lookup ignores case"); }
        using (var unusedCheck = await CheckDuplicate(admin, "vin", "UNUSED" + suffix))
        { Status(unusedCheck, HttpStatusCode.OK, "Unused VIN lookup succeeds"); Check(!(await unusedCheck.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("duplicate").GetBoolean(), "Unused VIN is not reported as duplicate"); }
        await using var verify = new SangRentalDbContext(options);
        var vehicle = await verify.Set<PhysicalVehicle>().SingleAsync(x => x.Id == id);
        var modelFiltered = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/fleet/vehicles?page=1&pageSize=100&modelIds={model}");
        Check(modelFiltered.EnumerateArray().All(item => item.GetProperty("modelId").GetGuid() == model), "Fleet model filter applies before pagination");
        var noMatchingModels = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/fleet/vehicles?page=1&pageSize=15&modelIds={Guid.NewGuid()}");
        Check(noMatchingModels.GetArrayLength() == 0, "Fleet model filter excludes other models");
        Status(await admin.GetAsync("/api/admin/fleet/vehicles?modelIds=invalid"), HttpStatusCode.BadRequest, "Invalid fleet model filter rejected");
        var normalizedPlate = new string(payload.Plate.Where(char.IsAsciiLetterOrDigit).Select(char.ToLowerInvariant).ToArray());
        foreach (var term in new[] { payload.Plate, normalizedPlate, $"XE-{id:N}" })
        {
            var searched = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/fleet/vehicles?page=1&pageSize=15&search={Uri.EscapeDataString(term)}");
            Check(searched.EnumerateArray().Any(item => item.GetProperty("id").GetGuid() == id), "Fleet search finds plate or asset code before pagination");
        }
        var excludedSearch = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/fleet/vehicles?search={Uri.EscapeDataString(normalizedPlate)}&modelIds={Guid.NewGuid()}");
        Check(excludedSearch.GetArrayLength() == 0, "Fleet search respects the model filter");
        Status(await admin.GetAsync($"/api/admin/fleet/vehicles?search={new string('a', 151)}"), HttpStatusCode.BadRequest, "Overlong fleet search rejected");
        Check(vehicle.AssetCode == $"XE-{id:N}" && vehicle.RecordLifecycle == "Active" && vehicle.OperationalStatus == "Ready" && vehicle.EngineNumber == "ENGINE", "Vehicle fields, code and state persisted");
        var details = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/fleet/vehicles/{id}");
        Check(details.GetProperty("engineNumber").GetString() == "ENGINE" && details.GetProperty("insuranceExpiresOn").GetString() == "2028-01-01", "Vehicle details expose saved intake fields");
        Check(await verify.Set<VehicleRegistration>().CountAsync(x => x.PhysicalVehicleId == id && x.ValidToUtc == null) == 1, "Registration saved once");
        Check(await verify.Set<VehicleInspection>().CountAsync(x => x.PhysicalVehicleId == id) == 1, "Ready inspection saved once");
        var media = await verify.Set<PhysicalVehicleMedia>().AsNoTracking().Where(x => x.PhysicalVehicleId == id).ToListAsync();
        Check(media.Count == 2 && media.All(x => x.StorageKey.StartsWith("private/VehicleMedia/", StringComparison.Ordinal)), "Photos and document use private storage");
        JsonElement? listedVehicle = null;
        for (var page = 1; page <= 1000 && listedVehicle is null; page++)
        {
            var list = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/fleet/vehicles?page={page}&pageSize=50");
            foreach (var item in list.EnumerateArray())
                if (item.GetProperty("id").GetGuid() == id) { listedVehicle = item.Clone(); break; }
            if (list.GetArrayLength() < 50) break;
        }
        Check(listedVehicle is not null && listedVehicle.Value.GetProperty("primaryPhotoId").GetGuid() == media.Single(x => x.Kind == "VehiclePhoto" && x.IsPrimary).Id, "Fleet list returns the physical vehicle's primary photo");
        Check(listedVehicle is not null && listedVehicle.Value.GetProperty("currentPlate").GetString() == payload.Plate, "Fleet list returns the current registration plate");
        var document = media.Single(x => x.Kind == "RegistrationDocument");
        var path = $"/api/admin/fleet/intake/vehicles/{id}/media/{document.Id}";
        Status(await anonymous.GetAsync(path), HttpStatusCode.Unauthorized, "Anonymous document denied");
        Status(await staff.GetAsync(path), HttpStatusCode.Forbidden, "Staff document denied");
        using var response = await admin.GetAsync(path);
        Status(response, HttpStatusCode.OK, "Admin document allowed");
        Check((await response.Content.ReadAsByteArrayAsync()).SequenceEqual(TestImage()), "Document original bytes preserved");
        Check(await verify.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityId == id && x.ActionCode == "PrivateMediaViewed"), "Private media access audited");
        async Task<string> CurrentVersion() => (await admin.GetFromJsonAsync<JsonElement>($"/api/admin/fleet/vehicles/{id}")).GetProperty("rowVersion").GetString()!;
        async Task<HttpResponseMessage> UploadMedia(HttpClient client, string action, Guid requestId, string version, bool withCsrf = true)
        {
            using var message = new HttpRequestMessage(HttpMethod.Post, $"/api/admin/fleet/intake/vehicles/{id}/media/{action}");
            if (withCsrf) { var token = await client.GetFromJsonAsync<JsonElement>("/auth/csrf"); message.Headers.Add("X-CSRF-TOKEN", token.GetProperty("requestToken").GetString()); }
            message.Headers.Add("If-Match", $"\"{version}\"");
            var form = new MultipartFormDataContent(); form.Add(new StringContent(requestId.ToString()), "requestId");
            form.Add(new ByteArrayContent(TestImage()), "file", "photo.png"); message.Content = form;
            return await client.SendAsync(message);
        }
        async Task<HttpResponseMessage> DeletePhoto(HttpClient client, Guid mediaId, string version, bool withCsrf = true)
        {
            using var message = new HttpRequestMessage(HttpMethod.Delete, $"/api/admin/fleet/intake/vehicles/{id}/media/{mediaId}");
            if (withCsrf) { var token = await client.GetFromJsonAsync<JsonElement>("/auth/csrf"); message.Headers.Add("X-CSRF-TOKEN", token.GetProperty("requestToken").GetString()); }
            message.Headers.Add("If-Match", $"\"{version}\"");
            return await client.SendAsync(message);
        }
        var version = await CurrentVersion();
        Status(await UploadMedia(staff, "photo", Guid.NewGuid(), version), HttpStatusCode.Forbidden, "Staff media upload denied");
        Status(await UploadMedia(admin, "photo", Guid.NewGuid(), version, false), HttpStatusCode.BadRequest, "Media upload requires CSRF");
        var addedPhoto = Guid.NewGuid();
        Status(await UploadMedia(admin, "photo", addedPhoto, version), HttpStatusCode.Created, "Additional physical vehicle photo uploaded");
        Status(await UploadMedia(admin, "photo", Guid.NewGuid(), version), HttpStatusCode.PreconditionFailed, "Stale media version rejected");
        version = await CurrentVersion();
        Status(await UploadMedia(admin, "photo", addedPhoto, version), HttpStatusCode.Conflict, "Repeated media request does not add another photo");
        var newPrimary = Guid.NewGuid();
        Status(await UploadMedia(admin, "primary", newPrimary, version), HttpStatusCode.Created, "Primary photo replaced");
        version = await CurrentVersion();
        Status(await DeletePhoto(staff, newPrimary, version), HttpStatusCode.Forbidden, "Staff primary photo deletion denied");
        Status(await DeletePhoto(admin, newPrimary, version, false), HttpStatusCode.BadRequest, "Primary photo deletion requires CSRF");
        Status(await DeletePhoto(admin, newPrimary, version), HttpStatusCode.NoContent, "Primary photo retired");
        Status(await DeletePhoto(admin, newPrimary, version), HttpStatusCode.PreconditionFailed, "Repeated primary deletion with stale version is rejected");
        version = await CurrentVersion();
        var restoredPrimary = Guid.NewGuid();
        Status(await UploadMedia(admin, "primary", restoredPrimary, version), HttpStatusCode.Created, "Primary photo can be added after removal");
        version = await CurrentVersion();
        Status(await DeletePhoto(staff, addedPhoto, version), HttpStatusCode.Forbidden, "Staff photo deletion denied");
        Status(await DeletePhoto(admin, addedPhoto, version, false), HttpStatusCode.BadRequest, "Photo deletion requires CSRF");
        Status(await DeletePhoto(admin, addedPhoto, version), HttpStatusCode.NoContent, "Additional photo retired");
        version = await CurrentVersion();
        var replacementDocument = Guid.NewGuid();
        Status(await UploadMedia(admin, "document", replacementDocument, version), HttpStatusCode.Created, "Registration document replaced");
        var history = await verify.Set<PhysicalVehicleMedia>().AsNoTracking().Where(x => x.PhysicalVehicleId == id).ToListAsync();
        Check(history.Single(x => x.Id == addedPhoto).RetiredAtUtc != null && history.Single(x => x.Id == document.Id).RetiredAtUtc != null
            && history.Single(x => x.Id == newPrimary).RetiredAtUtc != null && history.Single(x => x.Id == restoredPrimary).RetiredAtUtc == null, "Replaced and removed files remain in media history");
        Check(await verify.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityId == id && x.ActionCode == "PhotoRetired")
            && await verify.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityId == id && x.ActionCode == "RegistrationDocumentChanged"), "Media changes are audited");
        version = await CurrentVersion();
        var concurrentMedia = await Task.WhenAll(UploadMedia(admin, "photo", Guid.NewGuid(), version), UploadMedia(admin, "photo", Guid.NewGuid(), version));
        Check(concurrentMedia.Count(x => x.StatusCode == HttpStatusCode.Created) == 1 && concurrentMedia.Count(x => x.StatusCode == HttpStatusCode.PreconditionFailed) == 1, "Concurrent media changes reject a stale version");
        var bad = payload with { RequestId = Guid.NewGuid(), Plate = "44A" + suffix, InspectionExpiresOn = new DateOnly(2028, 1, 1) };
        Status(await Submit(admin, bad), HttpStatusCode.BadRequest, "Inspection date rejected for motorcycle");
        Check(!await verify.Set<PhysicalVehicle>().AnyAsync(x => x.Id == bad.RequestId), "Rejected motorcycle request leaves no vehicle");
        var carCategory = await CreateAsync(admin, "/api/admin/catalog/categories", new { vehicleFamilyCode = "Car", nameVi = "Intake car " + suffix, isActive = true });
        var car = await CreateAsync(admin, "/api/admin/catalog/models", new { categoryId = carCategory, brandId = brand, code = "intake-car-" + suffix, commercialName = "Intake car", isActive = true });
        var draft = payload with { RequestId = Guid.NewGuid(), ModelId = car, Plate = "45A" + suffix, Vin = null, InspectionExpiresOn = new DateOnly(2028, 2, 1), Ready = false };
        Status(await Submit(admin, draft), HttpStatusCode.Created, "Car draft intake succeeds");
        var savedDraft = await verify.Set<PhysicalVehicle>().AsNoTracking().SingleAsync(x => x.Id == draft.RequestId);
        Check(savedDraft.RecordLifecycle == "Draft" && savedDraft.OperationalStatus == "PendingInspection" && savedDraft.InspectionExpiresOn == draft.InspectionExpiresOn, "Car inspection date and draft state saved");
        Check(!await verify.Set<VehicleInspection>().AnyAsync(x => x.PhysicalVehicleId == draft.RequestId), "Draft does not fake a passed inspection");
        var plateRace = "46A" + suffix;
        var first = draft with { RequestId = Guid.NewGuid(), Plate = plateRace };
        var second = draft with { RequestId = Guid.NewGuid(), Plate = plateRace };
        var plateResults = await Task.WhenAll(Submit(admin, first), Submit(admin, second));
        Check(plateResults.Count(x => x.StatusCode == HttpStatusCode.Created) == 1 && plateResults.Count(x => x.StatusCode == HttpStatusCode.Conflict) == 1, "Concurrent duplicate plate creates only one vehicle");
        Check(await verify.Set<PhysicalVehicle>().CountAsync(x => x.Id == first.RequestId || x.Id == second.RequestId) == 1, "Duplicate plate loser has no partial vehicle");
        Console.WriteLine($"PASS: {checks} vehicle intake SQL, concurrency and authorization checks.");
    }
}

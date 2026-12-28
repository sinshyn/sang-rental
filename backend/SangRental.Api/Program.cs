using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using SangRental.Application;
using SangRental.Infrastructure;
using SangRental.Infrastructure.Media;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;
using SangRental.Api;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.OpenApi;
var builder = WebApplication.CreateBuilder(args.Where(a => a is not "--provision-admin" and not "--test-database").ToArray());
if (args.Contains("--test-database", StringComparer.Ordinal)) builder.Configuration.UseLocalTestDatabase();
// Console logging must not require Windows Event Log write permissions.
builder.Logging.ClearProviders();
builder.Logging.AddJsonConsole();
builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddAdminIdentity(builder.Configuration, builder.Environment.IsDevelopment(), !builder.Environment.IsDevelopment());
builder.Services.AddCustomerIdentity();
builder.Services.AddSingleton<DevelopmentBrevoSecretStore>();
builder.Services.AddExceptionHandler<ApiExceptionHandler>();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("login", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
    options.AddPolicy("brevo-test", context => RateLimitPartition.GetFixedWindowLimiter(
        context.User.Identity?.Name ?? context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
    options.AddPolicy("inquiries", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
});
builder.Services.AddOpenApi(options => options.AddOperationTransformer((operation, context, cancellationToken) =>
{
    var path = context.Description.RelativePath ?? "";
    if (path == "api/admin/fleet/tasks/{id}" || path == "api/admin/fleet/maintenance/{id}/complete"
        || (path == "api/admin/catalog/brands/{id}" && context.Description.HttpMethod == "DELETE"))
    {
        operation.Parameters ??= [];
        operation.Parameters.Add(new OpenApiParameter
        {
            Name = "If-Match", In = ParameterLocation.Header, Required = true,
            Description = "Quoted Base64 rowVersion from the latest GET response, for example \"AAAAAAAAB9E=\".",
            Schema = new OpenApiSchema { Type = JsonSchemaType.String }
        });
    }
    return Task.CompletedTask;
}));
builder.Services.AddProblemDetails();
var app = builder.Build();
if (!app.Environment.IsDevelopment()) _ = app.Services.GetRequiredService<SangRental.Application.Media.IMediaStorage>();
if (args.Contains("--provision-admin", StringComparer.Ordinal))
{
    try { await AdminBootstrapCommand.RunAsync(app.Services, args.Contains("--test-database", StringComparer.Ordinal)); }
    catch (Exception) { Console.Error.WriteLine("Không thể tạo Admin. Kiểm tra migration Identity, tài khoản đã có và yêu cầu mật khẩu."); Environment.ExitCode = 1; }
    return;
}
app.UseExceptionHandler();
app.UseStatusCodePages();
if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
    app.UseHttpsRedirection();
}
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();
app.UseAntiforgery();
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/openapi/v1.json", "SangRental Admin API v1");
        options.UseRequestInterceptor("(request) => { request.credentials = 'same-origin'; if (['GET', 'HEAD', 'OPTIONS'].includes((request.method || 'GET').toUpperCase())) return request; return fetch('/auth/csrf', { credentials: 'same-origin', cache: 'no-store' }).then(response => { if (!response.ok) throw new Error('HTTPS and a valid antiforgery token are required.'); return response.json(); }).then(token => { request.headers['X-CSRF-TOKEN'] = token.requestToken; return request; }); }");
    });
}
app.MapAdminEndpoints();
app.MapCustomerAuthEndpoints();
app.MapAdminCustomerEndpoints();
app.MapAdminEmployeeEndpoints();
app.MapCatalogManagementEndpoints();
app.MapArticleEndpoints();
app.MapCustomerAlbumEndpoints();
app.MapCustomerReviewEndpoints();
app.MapSystemSettingsEndpoints();
app.MapCompanySigningEndpoints();
app.MapHandoverReadinessEndpoints();
app.MapDeliveryFeeEndpoints();
app.MapBookingLocationEndpoints();
app.MapInquiryEndpoints();
app.MapCatalogOrderEndpoint();
app.MapFleetReadEndpoints();
app.MapVehicleIntakeEndpoints();
app.MapPublicCatalogEndpoints();
app.MapPublicPricingEndpoints();
app.MapSePayWebhookEndpoints();
app.MapBookingEndpoints();
app.MapBookingDocumentEndpoints();
app.MapNotificationEndpoints();
app.MapContentMediaEndpoints();
app.MapBrandDeleteEndpoint();
app.MapCatalogMediaEndpoints();
app.MapHealthChecks("/health/live", new HealthCheckOptions { Predicate = _ => false });
app.MapHealthChecks("/health/ready", new HealthCheckOptions { Predicate = check => check.Tags.Contains("ready") });
app.Run();
public partial class Program;

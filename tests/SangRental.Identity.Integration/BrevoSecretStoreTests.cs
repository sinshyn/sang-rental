using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyBrevoSecretStoreAsync()
    {
        var directory = Path.Combine(Path.GetTempPath(), "sangrental-brevo-test-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(directory);
        var path = Path.Combine(directory, "secrets.json");
        try
        {
            var environment = new BrevoTestEnvironment { EnvironmentName = "Development" };
            var store = new DevelopmentBrevoSecretStore(environment, path);
            var initial = await store.GetStatusAsync(CancellationToken.None);
            Check(!initial.Configured && initial.Version is null, "Initial key is absent");
            Check(await store.SetAsync("synthetic-test-key", null, CancellationToken.None), "Initial key stored");
            var first = await store.GetStatusAsync(CancellationToken.None);
            Check(first.Configured && first.Version is not null && first.Version != "synthetic-test-key", "Status exposes no key");
            Check(await store.SetSettingsAsync(null, "sender@example.test", "Synthetic Sender", first.Version, CancellationToken.None), "Sender settings saved without changing key");
            var senderSettings = await store.ReadSenderAsync(CancellationToken.None);
            Check(senderSettings.Email == "sender@example.test" && senderSettings.Name == "Synthetic Sender", "Sender settings round trip");
            first = await store.GetStatusAsync(CancellationToken.None);
            var results = await Task.WhenAll(store.SetAsync("synthetic-key-second", first.Version, CancellationToken.None),
                store.SetAsync("synthetic-key-third", first.Version, CancellationToken.None));
            Check(results.Count(x => x) == 1, "Concurrent updates reject stale versions");
            Check(!await store.SetAsync("synthetic-old-key", first.Version, CancellationToken.None), "Stale update rejected");
            await File.WriteAllTextAsync(path, "{\"unrelated\":\"keep\"}");
            await ExpectAsync<InvalidOperationException>(() => store.SetAsync("synthetic-new-key", null, CancellationToken.None));
            Check((await File.ReadAllTextAsync(path)).Contains("keep"), "Unrelated secrets are not overwritten");
            environment.EnvironmentName = "Production";
            await ExpectAsync<InvalidOperationException>(() => store.GetStatusAsync(CancellationToken.None));
            Console.WriteLine("PASS Brevo secret store checks.");
        }
        finally
        {
            foreach (var file in Directory.GetFiles(directory)) File.Delete(file);
            Directory.Delete(directory);
        }
    }

    private sealed class BrevoTestEnvironment : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = "Development";
        public string ApplicationName { get; set; } = "SangRentalTest";
        public string ContentRootPath { get; set; } = ".";
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }
}

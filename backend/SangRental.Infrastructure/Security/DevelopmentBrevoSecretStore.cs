using System.Text.Json;
using Microsoft.Extensions.Configuration.UserSecrets;
using Microsoft.Extensions.Hosting;

namespace SangRental.Infrastructure.Security;

/// <summary>Development-only Brevo key stored separately from the application's existing user secrets.</summary>
public sealed class DevelopmentBrevoSecretStore(IHostEnvironment environment, string? secretsPath = null)
{
    private const string SecretsId = "SangRental-Brevo-development";
    private static readonly SemaphoreSlim Gate = new(1, 1);

    public async Task<(bool Configured, string? Version)> GetStatusAsync(CancellationToken ct)
    {
        EnsureDevelopment();
        await Gate.WaitAsync(ct);
        try { var data = await ReadAsync(ct); return (!string.IsNullOrWhiteSpace(data.Key), data.Version); }
        finally { Gate.Release(); }
    }

    public Task<bool> SetAsync(string key, string? expectedVersion, CancellationToken ct) => SetSettingsAsync(key, null, null, expectedVersion, ct);

    public async Task<bool> SetSettingsAsync(string? key, string? senderEmail, string? senderName, string? expectedVersion, CancellationToken ct)
    {
        EnsureDevelopment();
        if (key is not null && (key.Length is < 8 or > 512 || key.Any(c => char.IsWhiteSpace(c) || char.IsControl(c))))
            throw new ArgumentException("Invalid API key.", nameof(key));
        await Gate.WaitAsync(ct);
        try
        {
            var path = secretsPath ?? PathHelper.GetSecretsPathFromSecretsId(SecretsId);
            var directory = Path.GetDirectoryName(path) ?? throw new InvalidOperationException();
            Directory.CreateDirectory(directory);
            // A dedicated secret file avoids changing SQL credentials in the shared secrets file.
            // CreateNew makes simultaneous writers fail closed, including across API processes.
            var lockPath = path + ".lock";
            await using var fileLock = new FileStream(lockPath, FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None);
            var current = await ReadAsync(ct);
            if (current.Version != expectedVersion) return false;
            var effectiveKey = key ?? current.Key;
            if (string.IsNullOrWhiteSpace(effectiveKey)) throw new ArgumentException("API key is required.");
            var existingSettings = await ReadSenderAsync(ct);
            var temporary = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
            try
            {
                await File.WriteAllTextAsync(temporary, JsonSerializer.Serialize(new Dictionary<string, string> { ["Brevo:ApiKey"] = effectiveKey, ["Brevo:Version"] = Guid.NewGuid().ToString("N"), ["Brevo:SenderEmail"] = senderEmail ?? existingSettings.Email ?? "", ["Brevo:SenderName"] = senderName ?? existingSettings.Name ?? "" }), ct);
                File.Move(temporary, path, true);
                return true;
            }
            finally { if (File.Exists(temporary)) File.Delete(temporary); }
        }
        finally { Gate.Release(); }
    }

    internal async Task<(string? Key, string? Version)> ReadAsync(CancellationToken ct)
    {
        EnsureDevelopment();
        var path = secretsPath ?? PathHelper.GetSecretsPathFromSecretsId(SecretsId);
        if (!File.Exists(path)) return (null, null);
        await using var file = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
        var secrets = await JsonSerializer.DeserializeAsync<Dictionary<string, string>>(file, cancellationToken: ct);
        if (secrets is null || secrets.Keys.Any(k => k is not ("Brevo:ApiKey" or "Brevo:Version" or "Brevo:SenderEmail" or "Brevo:SenderName")))
            throw new InvalidOperationException("Unexpected data in Brevo secrets file.");
        return (secrets?.GetValueOrDefault("Brevo:ApiKey"), secrets?.GetValueOrDefault("Brevo:Version"));
    }

    public async Task<(string? Email, string? Name)> ReadSenderAsync(CancellationToken ct)
    {
        EnsureDevelopment();
        var path = secretsPath ?? PathHelper.GetSecretsPathFromSecretsId(SecretsId);
        if (!File.Exists(path)) return (null, null);
        await using var file = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
        var data = await JsonSerializer.DeserializeAsync<Dictionary<string, string>>(file, cancellationToken: ct);
        if (data is null || data.Keys.Any(k => k is not ("Brevo:ApiKey" or "Brevo:Version" or "Brevo:SenderEmail" or "Brevo:SenderName"))) throw new InvalidOperationException("Unexpected data in Brevo secrets file.");
        return (data.GetValueOrDefault("Brevo:SenderEmail"), data.GetValueOrDefault("Brevo:SenderName"));
    }

    private void EnsureDevelopment()
    {
        if (!environment.IsDevelopment()) throw new InvalidOperationException("Development-only secret store.");
    }
}

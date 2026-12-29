using System.Collections.Concurrent;
using System.Threading.Channels;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;

namespace SangRental.Infrastructure.Persistence;

public sealed class SiteChangeNotifications
{
    private readonly ConcurrentDictionary<Guid, Channel<bool>> subscribers = new();

    public void Publish()
    {
        foreach (var channel in subscribers.Values) channel.Writer.TryWrite(true);
    }

    public async Task StreamAsync(HttpContext context)
    {
        context.Response.Headers.CacheControl = "no-cache, no-transform";
        context.Response.Headers.Append("X-Accel-Buffering", "no");
        context.Response.ContentType = "text/event-stream";
        var id = Guid.NewGuid();
        var channel = Channel.CreateBounded<bool>(new BoundedChannelOptions(1) { FullMode = BoundedChannelFullMode.DropOldest, SingleReader = true });
        subscribers[id] = channel;
        try
        {
            await context.Response.WriteAsync("data: changed\n\n", context.RequestAborted);
            await context.Response.Body.FlushAsync(context.RequestAborted);
            while (!context.RequestAborted.IsCancellationRequested)
            {
                using var heartbeat = CancellationTokenSource.CreateLinkedTokenSource(context.RequestAborted);
                heartbeat.CancelAfter(TimeSpan.FromSeconds(20));
                var changed = true;
                try { await channel.Reader.ReadAsync(heartbeat.Token); }
                catch (OperationCanceledException) when (!context.RequestAborted.IsCancellationRequested) { changed = false; }
                await context.Response.WriteAsync(changed ? "data: changed\n\n" : ": heartbeat\n\n", context.RequestAborted);
                await context.Response.Body.FlushAsync(context.RequestAborted);
            }
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested) { }
        finally { subscribers.TryRemove(id, out _); }
    }
}

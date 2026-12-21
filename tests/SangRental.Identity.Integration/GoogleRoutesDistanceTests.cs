using System.Net;
using System.Text;
using SangRental.Infrastructure.Maps;
using SangRental.Domain.Pricing;

internal static class GoogleRoutesDistanceTests
{
    public static async Task RunAsync()
    {
        using var handler = new FakeHandler();
        using var client = new HttpClient(handler);
        var service = new GoogleRoutesDistanceService(client);
        var result = await service.GetDistanceMetersAsync("Cửa hàng", "Điểm nhận", "test-key", CancellationToken.None);
        if (result != 10001 || !handler.ValidRequest) throw new InvalidOperationException("Route request or distance failed.");
        var feeService = new DeliveryDistanceQuoteService(service);
        DeliveryFeeBand[] bands = [new(10000, 0), new(null, 20000)];
        var feeQuote = await feeService.QuoteAsync("Store", "Destination", "test-key", bands, CancellationToken.None);
        if (feeQuote is null || feeQuote.DistanceMeters != 10001 || feeQuote.Fee != 20000
            || !feeQuote.PolicySnapshotJson.Contains("10001", StringComparison.Ordinal))
            throw new InvalidOperationException("Delivery quote or policy snapshot failed.");
        if (await feeService.QuoteAsync("Store", "Destination", "test-key", [new(10000, 0)], CancellationToken.None) is not null)
            throw new InvalidOperationException("Invalid policy accepted.");
        handler.Body = "{}";
        if (await feeService.QuoteAsync("Store", "Destination", "test-key", bands, CancellationToken.None) is not null)
            throw new InvalidOperationException("Missing route accepted for delivery fee.");
        if (await service.GetDistanceMetersAsync("Cửa hàng", "Điểm nhận", "test-key", CancellationToken.None) is not null) throw new InvalidOperationException("Missing route accepted.");
        handler.Status = HttpStatusCode.ServiceUnavailable;
        if (await service.GetDistanceMetersAsync("Cửa hàng", "Điểm nhận", "test-key", CancellationToken.None) is not null) throw new InvalidOperationException("Provider error accepted.");
        if (await service.GetDistanceMetersAsync("Cửa hàng", "Điểm nhận", "", CancellationToken.None) is not null) throw new InvalidOperationException("Missing key accepted.");
        using var mapHandler = new MapHandler();
        using var mapClient = new HttpClient(mapHandler);
        var resolver = new GoogleMapLocationResolver(mapClient);
        var coordinates = await resolver.ResolveAsync("https://maps.app.goo.gl/abcd1234", CancellationToken.None);
        if (coordinates != "16.0123,108.2345") throw new InvalidOperationException("Maps coordinates not resolved.");
        if (await resolver.ResolveAsync("https://evil.example/maps/test", CancellationToken.None) is not null)
            throw new InvalidOperationException("External map URL accepted.");
        mapHandler.Location = "https://evil.example/maps/place/example";
        if (await resolver.ResolveAsync("https://maps.app.goo.gl/abcd1234", CancellationToken.None) is not null)
            throw new InvalidOperationException("External redirect accepted.");
        handler.Status = HttpStatusCode.OK; handler.Body = "{\"routes\":[{\"distanceMeters\":10001}]}";
        await service.GetDistanceMetersAsync("16.0123,108.2345", "Destination", "test-key", CancellationToken.None);
        if (!handler.LastBody.Contains("latLng", StringComparison.Ordinal)) throw new InvalidOperationException("Coordinates were not passed as latLng.");
        Console.WriteLine("PASS Google Routes request and failure handling (mock HTTP).");
    }

    private sealed class FakeHandler : HttpMessageHandler
    {
        public bool ValidRequest { get; private set; }
        public string LastBody { get; private set; } = "";
        public string Body { get; set; } = "{\"routes\":[{\"distanceMeters\":10001}]}";
        public HttpStatusCode Status { get; set; } = HttpStatusCode.OK;
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            var body = await request.Content!.ReadAsStringAsync(cancellationToken);
            LastBody = body;
            ValidRequest = request.Method == HttpMethod.Post && request.RequestUri!.Host == "routes.googleapis.com"
                && request.Headers.GetValues("X-Goog-Api-Key").Single() == "test-key"
                && request.Headers.GetValues("X-Goog-FieldMask").Single() == "routes.distanceMeters"
                && body.Contains("DRIVE", StringComparison.Ordinal);
            return new HttpResponseMessage(Status) { Content = new StringContent(Body, Encoding.UTF8, "application/json") };
        }
    }

    private sealed class MapHandler : HttpMessageHandler
    {
        public string Location { get; set; } = "https://www.google.com/maps/place/Test/data=!3d16.0123!4d108.2345";
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            var response = new HttpResponseMessage(HttpStatusCode.Found);
            response.Headers.Location = new Uri(Location);
            return Task.FromResult(response);
        }
    }
}

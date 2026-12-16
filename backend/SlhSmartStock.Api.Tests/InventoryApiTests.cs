using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SlhSmartStock.Api;
using SlhSmartStock.Api.Models;
using SlhSmartStock.Api.Providers;
using Xunit;

namespace SlhSmartStock.Api.Tests;

public sealed class ApiFactory : WebApplicationFactory<Program>
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseContentRoot(Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../SlhSmartStock.Api")));
        builder.ConfigureAppConfiguration((_, configuration) => configuration.AddInMemoryCollection(
            new Dictionary<string, string?> { ["Inventory:MockLatencyMs"] = "0" }));
    }
}

public sealed class InventoryApiTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private readonly HttpClient client = factory.CreateClient();

    private async Task<T> Read<T>(string route)
    {
        using var response = await client.GetAsync(route);
        response.EnsureSuccessStatusCode();
        Assert.Contains("no-store", response.Headers.CacheControl!.ToString());
        var body = await response.Content.ReadFromJsonAsync<ApiResponse<T>>(InventoryJson.Options);
        Assert.NotNull(body);
        Assert.True(body.RetrievedAt > DateTimeOffset.UtcNow.AddMinutes(-1));
        return body.Data;
    }

    [Fact]
    public async Task HealthReportsBackendMockAndBranchesStayOrdered()
    {
        var status = await Read<ConnectionStatus>("/api/health");
        Assert.True(status.Connected);
        Assert.Equal("api", status.Source);
        Assert.Equal("mock", status.DataMode);
        Assert.Equal(new[] { "DM", "PH", "WB", "TJ" }, (await Read<Branch[]>("/api/branches")).Select(branch => branch.Code));
    }

    [Theory]
    [InlineData("1443", "1443")]
    [InlineData("baygon CONTROL", "1443")]
    [InlineData("  pRaI guLa  ", "DEMO001")]
    [InlineData("demo001", "DEMO001")]
    public async Task SearchFindsCodesAndMultipleDescriptionWords(string term, string expected)
    {
        var page = await Read<SearchPage>("/api/products/search?q=" + Uri.EscapeDataString(term));
        Assert.Equal(expected, Assert.Single(page.Items).ItemCode);
    }

    [Theory]
    [InlineData("9555222602057", "1443", "TIN")]
    [InlineData("249555222602057", "1443", "PETI")]
    [InlineData("029000010017", "DEMO001", "PCS")]
    public async Task BarcodePreservesValueAndMatchingUnit(string barcode, string expectedCode, string expectedUom)
    {
        var page = await Read<SearchPage>("/api/products/by-barcode?barcode=" + barcode);
        Assert.Equal(1, page.ExactBarcodeCount);
        var item = Assert.Single(page.Items);
        Assert.Equal(expectedCode, item.ItemCode);
        Assert.Equal(new[] { expectedUom }, item.MatchedUoms);
        Assert.Equal("barcode", item.Match);
    }

    [Fact]
    public async Task DuplicateBarcodesAreCountedAcrossPages()
    {
        var page = await Read<SearchPage>("/api/products/by-barcode?barcode=2002900000607&pageSize=1");
        Assert.Equal(2, page.ExactBarcodeCount);
        Assert.Equal(2, page.Total);
        Assert.Single(page.Items);
    }

    [Fact]
    public async Task InactiveFiltersAndExactExceptionsMatchFrontend()
    {
        Assert.Empty((await Read<SearchPage>("/api/products/search?q=sardin")).Items);
        Assert.Single((await Read<SearchPage>("/api/products/search?q=sardin&includeInactive=true")).Items);
        Assert.Empty((await Read<SearchPage>("/api/products/search?q=sirap")).Items);
        Assert.Single((await Read<SearchPage>("/api/products/search?q=sirap&hideMarked=false")).Items);
        Assert.False(Assert.Single((await Read<SearchPage>("/api/products/search?q=DEMO017")).Items).Active);
    }

    [Fact]
    public async Task BaygonDetailsPreserveSnapshotPricesClassificationAndReportedStock()
    {
        using var response = await client.GetAsync("/api/products/details?itemCode=1443");
        response.EnsureSuccessStatusCode();
        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal(JsonValueKind.String, json.RootElement.GetProperty("data").GetProperty("uoms")[0].GetProperty("conversion").ValueKind);
        Assert.Equal(JsonValueKind.String, json.RootElement.GetProperty("data").GetProperty("prices")[0].GetProperty("amount").ValueKind);
        Assert.False(json.RootElement.GetProperty("data").GetProperty("prices")[0].TryGetProperty("decimalPlaces", out _));
        var body = JsonSerializer.Deserialize<ApiResponse<ProductDetails>>(json.RootElement, InventoryJson.Options)!;
        var product = body.Data;
        Assert.Equal(body.RetrievedAt, product.RetrievedAt);
        Assert.Equal("2026-12-15", product.Snapshot!.Date);
        Assert.Null(product.Classification.Brand);
        Assert.Null(product.Classification.Category);
        Assert.Null(product.Classification.Class);
        Assert.Equal("PEST CON", product.Classification.Group);
        Assert.Equal(24m, product.Uoms.Single(unit => unit.Name == "PETI").Conversion);
        Assert.Equal(new[] { 16.30m, 378m }, product.Prices.Where(price => price.Level.IsDefault).Select(price => price.Amount));
        Assert.Equal(new[] { 305m, 35m, 105m, 148m }, product.Stock.Select(balance => balance.BaseQuantity));
        Assert.Equal(593m, product.Stock.Sum(balance => balance.BaseQuantity));
        Assert.Equal(23m, product.StockTotal!.ReportedQuantities!["PETI"]);
        Assert.Equal(41m, product.StockTotal.ReportedQuantities["TIN"]);
        Assert.Equal(593m, product.StockTotal.BaseQuantity);
        foreach (var balance in product.Stock)
            Assert.Equal(balance.BaseQuantity, balance.ReportedQuantities!["PETI"] * 24m + balance.ReportedQuantities["TIN"]);
    }

    [Fact]
    public async Task PriceAndStockRoutesHaveCompatibleArrayEnvelopes()
    {
        Assert.Equal(6, (await Read<SellingPrice[]>("/api/products/prices?itemCode=1443")).Length);
        Assert.Equal(4, (await Read<BranchStockBalance[]>("/api/products/stock?itemCode=1443")).Length);
    }

    [Fact]
    public async Task DecimalArithmeticPreservesNegativeAndFractionalStock()
    {
        var product = await Read<ProductDetails>("/api/products/details?itemCode=DEMO014");
        Assert.Equal(128.25m, product.StockTotal!.BaseQuantity);
        Assert.Equal(-2.5m, product.Stock.Single(balance => balance.BranchCode == "WB").BaseQuantity);
        Assert.Equal(81.375m / 25m, product.Stock[0].EquivalentQuantities!["BAG"]);
    }

    [Fact]
    public async Task OpeningAndRefreshingDetailsUseNewRetrievalTimes()
    {
        var before = await Read<ProductDetails>("/api/products/details?itemCode=1443");
        await Task.Delay(10);
        var after = await Read<ProductDetails>("/api/products/details?itemCode=1443");
        Assert.True(after.RetrievedAt > before.RetrievedAt);
        Assert.Equal(before.Snapshot, after.Snapshot);
    }

    [Theory]
    [InlineData("/api/products/search")]
    [InlineData("/api/products/search?q=a&page=0")]
    [InlineData("/api/products/search?q=a&pageSize=51")]
    [InlineData("/api/products/search?q=a&includeInactive=invalid")]
    [InlineData("/api/products/search?q=a&q=b")]
    [InlineData("/api/products/details?itemCode=%20")]
    public async Task InvalidParametersHaveStructuredErrors(string route)
    {
        using var response = await client.GetAsync(route);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("invalid_request", (await response.Content.ReadFromJsonAsync<ErrorResponse>())!.Error.Code);
    }

    [Fact]
    public async Task SpecialCharactersAreLiteralIdentifiersAndUnmatchedSearchIsEmpty()
    {
        using var response = await client.GetAsync("/api/products/details?itemCode=" + Uri.EscapeDataString("AB +/ & 00?"));
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("not_found", (await response.Content.ReadFromJsonAsync<ErrorResponse>())!.Error.Code);
        Assert.Empty((await Read<SearchPage>("/api/products/search?q=does-not-exist")).Items);
    }

    [Fact]
    public async Task SqlModeRemainsUnavailableOnEveryInventoryRoute()
    {
        using var sql = factory.WithWebHostBuilder(builder => builder.ConfigureAppConfiguration((_, config) =>
            config.AddInMemoryCollection(new Dictionary<string, string?> { ["Inventory:Provider"] = "SqlServer" })));
        using var http = sql.CreateClient();
        foreach (var path in new[] { "health", "branches", "products/search?q=1443", "products/by-barcode?barcode=9555222602057",
            "products/details?itemCode=1443", "products/prices?itemCode=1443", "products/stock?itemCode=1443" })
        {
            using var response = await http.GetAsync("/api/" + path);
            Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
            Assert.Equal("mapping_unverified", (await response.Content.ReadFromJsonAsync<ErrorResponse>())!.Error.Code);
        }
    }

    [Fact]
    public async Task ServiceFailureNeverSubstitutesInventory()
    {
        using var failed = factory.WithWebHostBuilder(builder => builder.ConfigureAppConfiguration((_, config) =>
            config.AddInMemoryCollection(new Dictionary<string, string?> { ["Inventory:SimulateUnavailable"] = "true" })));
        using var response = await failed.CreateClient().GetAsync("/api/products/details?itemCode=1443");
        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        var text = await response.Content.ReadAsStringAsync();
        Assert.DoesNotContain("stock", text);
    }

    [Fact]
    public async Task CorsAllowsOnlyConfiguredOrigins()
    {
        foreach (var origin in new[] { "http://127.0.0.1:5175", "https://unapproved.example" })
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, "/api/health");
            request.Headers.Add("Origin", origin);
            using var response = await client.SendAsync(request);
            Assert.Equal(origin.StartsWith("http://127"), response.Headers.Contains("Access-Control-Allow-Origin"));
        }
    }

    [Fact]
    public async Task OpenApiDocumentsTheContract()
    {
        using var response = await client.GetAsync("/openapi/v1.json");
        response.EnsureSuccessStatusCode();
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal(7, document.RootElement.GetProperty("paths").EnumerateObject().Count());
        Assert.Contains("reportedQuantities", document.RootElement.ToString());
        Assert.Equal(5, document.RootElement.GetProperty("paths").GetProperty("/api/products/search")
            .GetProperty("get").GetProperty("parameters").GetArrayLength());
    }

    [Fact]
    public async Task PendingRequestsObserveCancellation()
    {
        using var delayed = factory.WithWebHostBuilder(builder => builder.ConfigureAppConfiguration((_, config) =>
            config.AddInMemoryCollection(new Dictionary<string, string?> { ["Inventory:MockLatencyMs"] = "1000" })));
        using var http = delayed.CreateClient();
        using var cancellation = new CancellationTokenSource(40);
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() =>
            http.GetAsync("/api/products/search?q=1443", cancellation.Token));
    }
}

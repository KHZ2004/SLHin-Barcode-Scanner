using System.Text.Json;
using SlhSmartStock.Api.Models;

namespace SlhSmartStock.Api.Providers;

public sealed class MockInventoryProvider : IInventoryProvider
{
    private readonly InventoryFixture fixture;
    private readonly IConfiguration configuration;
    private readonly TimeProvider clock;

    public MockInventoryProvider(IConfiguration configuration, TimeProvider clock)
    {
        this.configuration = configuration;
        this.clock = clock;
        using var stream = typeof(MockInventoryProvider).Assembly.GetManifestResourceStream("SlhSmartStock.Api.Fixtures.inventory.json")
            ?? throw new InvalidOperationException("Inventory fixtures are missing.");
        fixture = JsonSerializer.Deserialize<InventoryFixture>(stream, InventoryJson.Options)
            ?? throw new InvalidOperationException("Inventory fixtures are invalid.");
        foreach (var product in fixture.Products)
        {
            if (product.Uoms.Any(unit => unit.Conversion <= 0))
                throw new InvalidOperationException("Fixture conversion rates must be positive.");
            if (product.StockTotal is { } total && total.BaseQuantity != product.Stock.Sum(balance => balance.BaseQuantity))
                throw new InvalidOperationException("Fixture stock total does not reconcile.");
        }
    }

    private async Task AvailableAsync(CancellationToken cancellationToken)
    {
        var latency = Math.Clamp(configuration.GetValue("Inventory:MockLatencyMs", 30), 0, 5000);
        await Task.Delay(latency, cancellationToken);
        if (configuration.GetValue("Inventory:SimulateUnavailable", false))
            throw new InventoryException("unavailable", "The development inventory provider is unavailable.", 503);
    }

    public async Task<ConnectionStatus> CheckConnectionAsync(CancellationToken cancellationToken)
    {
        await AvailableAsync(cancellationToken);
        return new(true, clock.GetUtcNow(), "api", "mock", "MockInventoryProvider");
    }

    public async Task<Branch[]> GetBranchesAsync(CancellationToken cancellationToken)
    {
        await AvailableAsync(cancellationToken);
        return fixture.Branches.OrderBy(branch => branch.DisplayOrder).ToArray();
    }

    public async Task<SearchPage> SearchAsync(string term, SearchOptions options, bool barcodeOnly, CancellationToken cancellationToken)
    {
        await AvailableAsync(cancellationToken);
        var matches = new List<ProductSearchResult>();
        var words = term.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries);
        foreach (var product in fixture.Products)
        {
            cancellationToken.ThrowIfCancellationRequested();
            var matchedUoms = product.Uoms.Where(unit => unit.Barcodes.Any(barcode => barcode.Value == term))
                .Select(unit => unit.Name).ToArray();
            var exactCode = product.ItemCode.Equals(term, StringComparison.OrdinalIgnoreCase);
            var match = matchedUoms.Length > 0 ? "barcode" : exactCode ? "item-code" : "keyword";
            if (barcodeOnly && match != "barcode") continue;
            if (match == "keyword")
            {
                if ((!product.Active && !options.IncludeInactive) ||
                    (options.HideMarked && product.Description.StartsWith("XXXXX", StringComparison.OrdinalIgnoreCase)))
                    continue;
                if (!words.All(word => product.ItemCode.Contains(word, StringComparison.OrdinalIgnoreCase) ||
                    product.Description.Contains(word, StringComparison.OrdinalIgnoreCase))) continue;
            }
            matches.Add(new ProductSearchResult
            {
                ItemCode = product.ItemCode, Description = product.Description, Active = product.Active,
                Brand = product.Brand, ImageUrl = product.ImageUrl, BaseUom = product.BaseUom,
                Match = match, MatchedUoms = matchedUoms,
            });
        }
        var codeMatches = matches.All(product => product.ItemCode.Contains(term, StringComparison.OrdinalIgnoreCase));
        var ordered = matches.OrderBy(product => product.Rank).ThenByDescending(product => product.Active)
            .ThenBy(product => codeMatches ? product.ItemCode : product.Description, StringComparer.OrdinalIgnoreCase)
            .ThenBy(product => product.ItemCode, StringComparer.Ordinal);
        var offset = ((long)options.Page - 1) * options.PageSize;
        var items = offset >= matches.Count ? [] : ordered.Skip((int)offset).Take(options.PageSize).ToArray();
        return new(items, matches.Count, options.Page, options.PageSize, matches.Count(product => product.Match == "barcode"));
    }

    public async Task<ProductDetails> GetDetailsAsync(string itemCode, CancellationToken cancellationToken)
    {
        await AvailableAsync(cancellationToken);
        var product = fixture.Products.FirstOrDefault(item => item.ItemCode.Equals(itemCode, StringComparison.OrdinalIgnoreCase))
            ?? throw new InventoryException("not_found", "The requested product could not be found.", 404);
        Dictionary<string, decimal> Equivalents(decimal quantity) =>
            product.Uoms.ToDictionary(unit => unit.Name, unit => quantity / unit.Conversion);
        var total = product.StockTotal ?? new StockQuantity { BaseQuantity = product.Stock.Sum(balance => balance.BaseQuantity) };
        return product with
        {
            RetrievedAt = clock.GetUtcNow(),
            Stock = product.Stock.Select(balance => balance with { EquivalentQuantities = Equivalents(balance.BaseQuantity) }).ToArray(),
            StockTotal = total with { EquivalentQuantities = Equivalents(total.BaseQuantity) },
        };
    }
}

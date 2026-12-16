using SlhSmartStock.Api.Models;
using SlhSmartStock.Api.Providers;

namespace SlhSmartStock.Api.Endpoints;

public static class InventoryEndpoints
{
    public static void MapInventory(this WebApplication app)
    {
        var api = app.MapGroup("/api").WithTags("Inventory");
        api.MapGet("/health", async (IInventoryProvider provider, CancellationToken ct) =>
        {
            var status = await provider.CheckConnectionAsync(ct);
            return TypedResults.Ok(new ApiResponse<ConnectionStatus>(status, status.CheckedAt));
        }).WithName("Health").WithSummary("Check the active provider and its data mode.");

        api.MapGet("/branches", async (IInventoryProvider provider, TimeProvider clock, CancellationToken ct) =>
            TypedResults.Ok(new ApiResponse<Branch[]>(await provider.GetBranchesAsync(ct), clock.GetUtcNow())))
            .WithName("Branches").WithSummary("List configured branches in display order.");

        api.MapGet("/products/search", (HttpContext context, IInventoryProvider provider, TimeProvider clock, CancellationToken ct) =>
            Search(context, provider, clock, false, ct))
            .WithName("SearchProducts").WithDescription("Query parameters q, includeInactive, hideMarked, page (1-based), pageSize (1–50).");

        api.MapGet("/products/by-barcode", (HttpContext context, IInventoryProvider provider, TimeProvider clock, CancellationToken ct) =>
            Search(context, provider, clock, true, ct))
            .WithName("FindByBarcode").WithDescription("Query parameters barcode, includeInactive, hideMarked, page, pageSize. Matches exact strings including leading zeros.");

        api.MapGet("/products/details", async (HttpContext context, IInventoryProvider provider, CancellationToken ct) =>
        {
            var product = await provider.GetDetailsAsync(RequestValidation.Required(context.Request.Query, "itemCode"), ct);
            return TypedResults.Ok(new ApiResponse<ProductDetails>(product, product.RetrievedAt));
        }).WithName("ProductDetails").WithDescription("Query parameter itemCode. Retrieves a coherent product snapshot.");

        api.MapGet("/products/stock", async (HttpContext context, IInventoryProvider provider, CancellationToken ct) =>
        {
            var product = await provider.GetDetailsAsync(RequestValidation.Required(context.Request.Query, "itemCode"), ct);
            return TypedResults.Ok(new ApiResponse<BranchStockBalance[]>(product.Stock, product.RetrievedAt));
        }).WithName("ProductStock").WithDescription("Query parameter itemCode. Base quantities, reported UOM counts and derived equivalents. Company totals are available in details.");

        api.MapGet("/products/prices", async (HttpContext context, IInventoryProvider provider, CancellationToken ct) =>
        {
            var product = await provider.GetDetailsAsync(RequestValidation.Required(context.Request.Query, "itemCode"), ct);
            return TypedResults.Ok(new ApiResponse<SellingPrice[]>(product.Prices, product.RetrievedAt));
        }).WithName("ProductPrices").WithDescription("Query parameter itemCode. Configured UOM and price level amounts.");

        ((IEndpointConventionBuilder)api).Add(endpoint =>
        {
            foreach (var status in new[] { 400, 404, 503 })
                endpoint.Metadata.Add(new Microsoft.AspNetCore.Http.ProducesResponseTypeMetadata(
                    status, typeof(ErrorResponse), ["application/json"]));
        });
    }

    private static async Task<Microsoft.AspNetCore.Http.HttpResults.Ok<ApiResponse<SearchPage>>> Search(
        HttpContext context, IInventoryProvider provider, TimeProvider clock, bool barcodeOnly, CancellationToken ct)
    {
        var term = RequestValidation.Required(context.Request.Query, barcodeOnly ? "barcode" : "q");
        var result = await provider.SearchAsync(term, RequestValidation.Search(context.Request.Query), barcodeOnly, ct);
        return TypedResults.Ok(new ApiResponse<SearchPage>(result, clock.GetUtcNow()));
    }
}

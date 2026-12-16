using System.Text.Json.Serialization;

namespace SlhSmartStock.Api.Models;

public record Branch(string Code, string Name, int DisplayOrder);
public record ProductClassification(string? Group, string? Type, string? Brand, string? Category, string? Class);
public record ProductBarcode(string Value, string Uom);
public record ProductUom(string Name, bool IsBase, decimal Conversion, ProductBarcode[] Barcodes);
public record PriceLevel(string Code, string Name, bool IsDefault);
public record SellingPrice(string Uom, string? BranchCode, PriceLevel Level, decimal Amount,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? DecimalPlaces);
public record StockQuantity
{
    public decimal BaseQuantity { get; init; }
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public Dictionary<string, decimal>? ReportedQuantities { get; init; }
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public Dictionary<string, decimal>? EquivalentQuantities { get; init; }
}
public record BranchStockBalance : StockQuantity
{
    public required string BranchCode { get; init; }
}
public record ProductSnapshot(string Source, string Date);
public record Product
{
    public required string ItemCode { get; init; }
    public required string Description { get; init; }
    public bool Active { get; init; }
    public string? Brand { get; init; }
    public string? ImageUrl { get; init; }
    public required string BaseUom { get; init; }
}
public record ProductDetails : Product
{
    public required ProductClassification Classification { get; init; }
    public required ProductUom[] Uoms { get; init; }
    public required SellingPrice[] Prices { get; init; }
    public required BranchStockBalance[] Stock { get; init; }
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public StockQuantity? StockTotal { get; init; }
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public ProductSnapshot? Snapshot { get; init; }
    public DateTimeOffset RetrievedAt { get; init; }
}
public record ProductSearchResult : Product
{
    public required string Match { get; init; }
    public required string[] MatchedUoms { get; init; }
    [JsonIgnore]
    public int Rank => Match switch { "barcode" => 0, "item-code" => 1, _ => 2 };
}
public record SearchOptions(bool IncludeInactive = false, bool HideMarked = true, int Page = 1, int PageSize = 15);
public record SearchPage(ProductSearchResult[] Items, int Total, int Page, int PageSize, int ExactBarcodeCount);
public record ConnectionStatus(bool Connected, DateTimeOffset CheckedAt, string Source, string DataMode, string Provider);
public record ApiResponse<T>(T Data, DateTimeOffset RetrievedAt);
public record ApiError(string Code, string Message);
public record ErrorResponse(ApiError Error);
public record InventoryFixture(Branch[] Branches, ProductDetails[] Products);

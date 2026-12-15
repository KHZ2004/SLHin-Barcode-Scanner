using SlhSmartStock.Api.Models;

namespace SlhSmartStock.Api.Providers;

public interface IInventoryProvider
{
    Task<ConnectionStatus> CheckConnectionAsync(CancellationToken cancellationToken);
    Task<Branch[]> GetBranchesAsync(CancellationToken cancellationToken);
    Task<SearchPage> SearchAsync(string term, SearchOptions options, bool barcodeOnly, CancellationToken cancellationToken);
    Task<ProductDetails> GetDetailsAsync(string itemCode, CancellationToken cancellationToken);
}

public sealed class InventoryException(string code, string message, int statusCode) : Exception(message)
{
    public string Code { get; } = code;
    public int StatusCode { get; } = statusCode;
}

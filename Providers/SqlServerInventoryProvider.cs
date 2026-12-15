using Microsoft.Data.SqlClient;
using SlhSmartStock.Api.Models;

namespace SlhSmartStock.Api.Providers;

// Connection creation is reserved for a future verified read-only adapter.
// This provider never opens a connection or executes a command.
public sealed class SqlServerInventoryProvider : IInventoryProvider
{
    public static SqlConnectionStringBuilder ConnectionOptions(string configuredConnectionString) =>
        new(configuredConnectionString) { ApplicationName = "SLH Smart Stock", ApplicationIntent = ApplicationIntent.ReadOnly };

    private static InventoryException Unavailable() => new(
        "mapping_unverified", "AutoCount integration is unavailable pending verified schema and mappings.", 503);

    public Task<ConnectionStatus> CheckConnectionAsync(CancellationToken cancellationToken) => Task.FromException<ConnectionStatus>(Unavailable());
    public Task<Branch[]> GetBranchesAsync(CancellationToken cancellationToken) => Task.FromException<Branch[]>(Unavailable());
    public Task<SearchPage> SearchAsync(string term, SearchOptions options, bool barcodeOnly, CancellationToken cancellationToken) =>
        Task.FromException<SearchPage>(Unavailable());
    public Task<ProductDetails> GetDetailsAsync(string itemCode, CancellationToken cancellationToken) =>
        Task.FromException<ProductDetails>(Unavailable());
}

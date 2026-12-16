using System.Net;
using SlhSmartStock.Api;
using SlhSmartStock.Api.Endpoints;
using SlhSmartStock.Api.Models;
using SlhSmartStock.Api.Providers;

var builder = WebApplication.CreateBuilder(args);
builder.Configuration.AddJsonFile("appsettings.local.json", optional: true, reloadOnChange: true).AddEnvironmentVariables().AddCommandLine(args);

// This unauthenticated host is for local development and automated tests.
if (!builder.Environment.IsDevelopment() && !builder.Environment.IsEnvironment("Testing"))
    throw new InvalidOperationException("Phase 2.1 API requires the Development environment.");

builder.Services.AddSingleton(TimeProvider.System);
builder.Services.ConfigureHttpJsonOptions(options => options.SerializerOptions.Converters.Add(new DecimalTextConverter()));
builder.Services.AddOpenApi(options =>
{
    options.AddOperationTransformer(InventoryOpenApi.DescribeQueries);
    options.AddSchemaTransformer((schema, context, _) =>
    {
        if (context.JsonTypeInfo.Type == typeof(decimal))
        {
            schema.Type = Microsoft.OpenApi.JsonSchemaType.String;
            schema.Format = "decimal";
        }
        return Task.CompletedTask;
    });
});
var origins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
foreach (var origin in origins)
{
    if (!Uri.TryCreate(origin, UriKind.Absolute, out var uri) ||
        !uri.IsLoopback || (uri.Scheme != "http" && uri.Scheme != "https") ||
        uri.AbsolutePath != "/" || uri.Query.Length > 0 || uri.Fragment.Length > 0 || uri.UserInfo.Length > 0)
        throw new InvalidOperationException("Development CORS origins must be explicit loopback HTTP(S) origins.");
}
builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy.WithOrigins(origins).WithMethods("GET").WithHeaders("Accept")));
builder.Services.AddSingleton<IInventoryProvider>(services =>
{
    var providerName = services.GetRequiredService<IConfiguration>()["Inventory:Provider"] ?? "Mock";
    return providerName.ToUpperInvariant() switch
    {
        "MOCK" => ActivatorUtilities.CreateInstance<MockInventoryProvider>(services),
        "SQLSERVER" => new SqlServerInventoryProvider(),
        _ => throw new InvalidOperationException("Inventory:Provider must be Mock or SqlServer."),
    };
});

var app = builder.Build();
app.Use(async (context, next) =>
{
    context.Response.Headers.CacheControl = "no-store";
    if (context.Connection.RemoteIpAddress is { } remote && !IPAddress.IsLoopback(remote))
    {
        context.Response.StatusCode = 403;
        await context.Response.WriteAsJsonAsync(new ErrorResponse(new("local_only", "This development API requires a loopback connection.")));
        return;
    }
    try
    {
        await next(context);
        if (context.Response.StatusCode >= 400 && !context.Response.HasStarted && context.Response.ContentLength is null)
            await context.Response.WriteAsJsonAsync(new ErrorResponse(new("http_error", "The requested API operation could not be completed.")));
    }
    catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested) { }
    catch (InventoryException error)
    {
        context.Response.StatusCode = error.StatusCode;
        await context.Response.WriteAsJsonAsync(new ErrorResponse(new(error.Code, error.Message)));
    }
    catch (Exception error)
    {
        app.Logger.LogError(error, "Inventory request failed.");
        context.Response.StatusCode = 500;
        await context.Response.WriteAsJsonAsync(new ErrorResponse(new("internal_error", "The inventory service could not complete the request.")));
    }
});
app.UseCors();
app.MapOpenApi();
app.MapInventory();
app.Run();

public partial class Program;

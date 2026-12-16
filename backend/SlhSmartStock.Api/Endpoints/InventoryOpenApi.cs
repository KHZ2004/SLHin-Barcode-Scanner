using Microsoft.OpenApi;

namespace SlhSmartStock.Api.Endpoints;

public static class InventoryOpenApi
{
    public static Task DescribeQueries(OpenApiOperation operation,
        Microsoft.AspNetCore.OpenApi.OpenApiOperationTransformerContext context, CancellationToken cancellationToken)
    {
        var path = context.Description.RelativePath ?? "";
        var search = path.EndsWith("/search", StringComparison.Ordinal) || path.EndsWith("/by-barcode", StringComparison.Ordinal);
        var barcode = path.EndsWith("/by-barcode", StringComparison.Ordinal);
        var product = path.StartsWith("api/products/", StringComparison.Ordinal);
        if (!product) return Task.CompletedTask;
        operation.Parameters ??= [];
        operation.Parameters.Add(new OpenApiParameter
        {
            Name = search ? barcode ? "barcode" : "q" : "itemCode",
            In = ParameterLocation.Query,
            Required = true,
            Description = "Trimmed string, 1–200 characters. Codes and barcode values preserve leading zeros.",
            Schema = new OpenApiSchema { Type = JsonSchemaType.String, MinLength = 1, MaxLength = 200 },
        });
        if (search)
        {
            foreach (var name in new[] { "includeInactive", "hideMarked", "page", "pageSize" })
            {
                var numeric = name is "page" or "pageSize";
                operation.Parameters.Add(new OpenApiParameter
                {
                    Name = name, In = ParameterLocation.Query, Required = false,
                    Description = name switch
                    {
                        "includeInactive" => "Default false. Exact identifier matches can still return inactive items.",
                        "hideMarked" => "Default true. Filter descriptions starting with XXXXX for keyword searches.",
                        "page" => "Default 1. Results use stable ordering.",
                        _ => "Default 15. Maximum 50.",
                    },
                    Schema = new OpenApiSchema { Type = numeric ? JsonSchemaType.Integer : JsonSchemaType.Boolean },
                });
            }
        }
        return Task.CompletedTask;
    }
}

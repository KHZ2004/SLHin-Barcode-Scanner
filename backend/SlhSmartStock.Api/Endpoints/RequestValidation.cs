using System.Globalization;
using SlhSmartStock.Api.Models;
using SlhSmartStock.Api.Providers;

namespace SlhSmartStock.Api.Endpoints;

public static class RequestValidation
{
    private static string? Single(IQueryCollection query, string name)
    {
        if (!query.TryGetValue(name, out var values)) return null;
        if (values.Count != 1) throw Invalid(name);
        return values[0];
    }

    public static string Required(IQueryCollection query, string name)
    {
        var value = Single(query, name)?.Trim();
        if (string.IsNullOrEmpty(value) || value.Length > 200 || value.Any(char.IsControl))
            throw Invalid(name);
        return value;
    }

    public static SearchOptions Search(IQueryCollection query) => new(
        Boolean(query, "includeInactive", false),
        Boolean(query, "hideMarked", true),
        Integer(query, "page", 1, int.MaxValue),
        Integer(query, "pageSize", 15, 50));

    private static bool Boolean(IQueryCollection query, string name, bool fallback)
    {
        var value = Single(query, name);
        if (value is null) return fallback;
        return bool.TryParse(value, out var parsed) ? parsed : throw Invalid(name);
    }

    private static int Integer(IQueryCollection query, string name, int fallback, int max)
    {
        var value = Single(query, name);
        if (value is null) return fallback;
        return int.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out var parsed) &&
            parsed >= 1 && parsed <= max ? parsed : throw Invalid(name);
    }

    private static InventoryException Invalid(string name) => new("invalid_request", "Invalid or missing query parameter '" + name + "'.", 400);
}

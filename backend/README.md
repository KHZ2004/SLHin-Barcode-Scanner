# SLH Smart Stock API

Current direction, 16 December 2026. The published GitHub Pages application is the baseline. Local development and production previews use the same frontend catalog, defaults, hash routes and labels. Start-Local.ps1 builds and previews this application on port 5175. The old Start-FrontendApi.ps1 forwards to that command. The C# API and its tests remain future integration work. Earlier API-mode instructions below record the previous phase.


Phase 2.1 uses a self-hosted ASP.NET Core API and the existing fixtures. The Baygon reference is a fixed AutoCount snapshot dated 15 December 2026.

## Requirements and startup

Install the .NET 10 LTS SDK. This workstation has SDK 10.0.405 under LOCALAPPDATA/SLHSmartStockTooling/dotnet. The startup script detects this installation as well as dotnet on PATH. [Microsoft support policy](https://dotnet.microsoft.com/en-us/platform/support/policy)

From the repository root, run in one PowerShell terminal.

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File ./scripts/Start-ApiMock.ps1
```

In a second terminal, start the frontend.

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File ./scripts/Start-FrontendApi.ps1
```

Open http://127.0.0.1:5175/. The badge and connection indicator show Backend mock. If port 5175 has an old Vite process, stop that process first.

The startup script sets VITE_INVENTORY_MODE=api-mock and leaves VITE_INVENTORY_API_BASE_URL empty. Requests to /api on the Vite origin are proxied to SLH_DEV_API_TARGET, defaulting to http://127.0.0.1:5080. Only loopback HTTP(S) targets are accepted. An unavailable backend returns a structured 503 through the proxy, allowing stale feedback and retry.

GitHub Pages remains a separate frontend mock environment and runs independently of this API. It is used for mobile UI and physical barcode testing. Local API integration is tested on the Windows computer. Company-server deployment is a later phase.

With dotnet on PATH, the equivalent backend command is `dotnet run --project backend/SlhSmartStock.Api --launch-profile LocalMock`. The backend listens on http://127.0.0.1:5080. Its development profile sets ASPNETCORE_ENVIRONMENT to Development. OpenAPI JSON is served at http://127.0.0.1:5080/openapi/v1.json.

## Architecture and data

HTTP endpoints validate query parameters, call IInventoryProvider, and serialize typed responses. MockInventoryProvider reads the embedded Fixtures/inventory.json catalog. The fixture holds the same 19 products as the frontend. Tests detect drift. Regenerate it after an intentional catalog update with `node scripts/export-backend-fixtures.mjs`, then rebuild the API.

SqlServerInventoryProvider references Microsoft.Data.SqlClient. All its operations return HTTP 503 with code mapping_unverified. It opens no connection and executes no SQL. The connection-string builder helper only prepares read-only connection intent for the eventual verified adapter. A database permission grant will still be required to enforce read-only access.

The isolated SDK adapter remains a future integration boundary. Verify whether the dealer's assemblies require .NET Framework 4.8 before selecting a host.

## Configuration

The tracked appsettings.json contains safe defaults. Optional appsettings.local.json is Git-ignored and reloads during development. Backend environment variables take precedence over that file. Command-line settings take precedence over environment variables. Restart the host after changing Inventory:Provider, CORS, or listening settings.

| Setting | Default | Purpose |
| --- | --- | --- |
| Inventory__Provider | Mock | Mock or SqlServer |
| Inventory__MockLatencyMs | 30 | Simulated delay, bounded from 0 to 5000 milliseconds |
| Inventory__SimulateUnavailable | false | Return structured 503 errors for development testing |
| ConnectionStrings__AutoCount | Empty | Future server-side connection string |
| Cors__AllowedOrigins__0, etc. | Listed in appsettings.json | Explicit approved loopback HTTP(S) origins |

Use environment variables, dotnet user-secrets, or protected server secret storage for eventual credentials. Local override files must stay off GitHub. The API includes no credential input or SQL execution endpoint.

The current host requires Development or the automated Testing environment. It binds to loopback by default and rejects remote client IPs. CORS allows GET only from approved local origins. Public GitHub Pages continues using the frontend catalog.

## Contract

Every successful response uses `{ "data": ..., "retrievedAt": "<UTC ISO timestamp>" }`. Errors use `{ "error": { "code": "...", "message": "..." } }`. Responses use Cache-Control no-store. Currency amounts, conversion rates, and stock quantities are decimal strings. The backend calculates with C# decimal.

| GET endpoint | Query parameters | data |
| --- | --- | --- |
| /api/health | None | connected, checkedAt, source, dataMode, provider |
| /api/branches | None | Ordered branch array |
| /api/products/search | q, includeInactive, hideMarked, page, pageSize | SearchPage |
| /api/products/by-barcode | barcode, includeInactive, hideMarked, page, pageSize | SearchPage |
| /api/products/details | itemCode | ProductDetails with stockTotal and snapshot metadata where supplied |
| /api/products/stock | itemCode | BranchStockBalance array |
| /api/products/prices | itemCode | SellingPrice array |

Search defaults to page 1, pageSize 15, includeInactive false, hideMarked true. Page size must be between 1 and 50. Required identifiers are trimmed strings of 1–200 characters. Encode query parameters. Duplicate scalar parameters are rejected. Exact code and barcode matches can reveal inactive records. SearchPage includes an unpaginated exactBarcodeCount.

HTTP 200 with an empty array represents an unmatched search. Invalid parameters return 400, missing product details return 404, and unavailable providers return 503. Unknown paths and unsupported methods also use the error envelope.

Details return one retrieval timestamp matching the envelope. Snapshot metadata retains its original date independently. Refresh updates the retrieval timestamp while the fixed snapshot remains dated. Reported UOM quantities remain separate from equivalentQuantities calculated from the base stock. Company totals sum base quantities once.

## Tests and builds

From the repository root with dotnet on PATH.

```powershell
dotnet test backend/SlhSmartStock.Api.Tests -c Release
dotnet publish backend/SlhSmartStock.Api -c Release -o backend/artifacts/publish
npm.cmd test
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run build
```

The API tests use ASP.NET Core's in-process test host. Browser integration checks additionally exercise the running C# API over HTTP. See the Phase 2.1 report in the repository root for actual results.

## Future production access

Obtain authorized SQL Server instance and database names, network and TLS information, authentication method, read-only identity, AutoCount version, location configuration, supported read mechanism, and dealer-confirmed mappings. Follow [DATABASE_DISCOVERY_PLAN.md](DATABASE_DISCOVERY_PLAN.md).

Before operational access, establish authentication, TLS, access controls, validated parameterized reads, timeouts, monitoring, and reconciliation to official AutoCount reports. Revisit host restrictions deliberately when introducing those controls.

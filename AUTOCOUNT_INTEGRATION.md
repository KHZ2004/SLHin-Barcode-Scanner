# AutoCount 2.2 integration

Current direction, 16 December 2026. The published GitHub Pages application is the baseline. Local development and production previews use the same frontend catalog, defaults, hash routes and labels. Start-Local.ps1 builds and previews this application on port 5175. The old Start-FrontendApi.ps1 forwards to that command. The C# API and its tests remain future integration work. Earlier API-mode instructions below record the previous phase.


## Architecture

Local React API development can use Vite's /api proxy, configured with VITE_INVENTORY_MODE=api-mock, an empty VITE_INVENTORY_API_BASE_URL, and SLH_DEV_API_TARGET=http://127.0.0.1:5080. The proxy accepts loopback targets only. GitHub Pages builds remain independent frontend mock apps. Future deployment will host the application securely on the company server after verified integration.

Phase 2.1 implements the local mock API under backend/SlhSmartStock.Api using .NET 10 LTS. Start it using scripts/Start-ApiMock.ps1 and use scripts/Start-FrontendApi.ps1 for the React client. See [backend documentation](backend/README.md) for the implemented contract and configuration.

The SQL Server provider returns mapping_unverified with HTTP 503. It references Microsoft.Data.SqlClient and prepares a connection-string options boundary without opening a database connection. The [read-only discovery plan](backend/DATABASE_DISCOVERY_PLAN.md) requires authorized access before mappings can be implemented.

The health data includes dataMode (mock or future autocount) and provider, alongside source=api. Snapshot details preserve the original date separately from the successful server retrieval timestamp. BranchStockBalance and stockTotal support reportedQuantities and derived equivalentQuantities keyed by UOM. The stock endpoint keeps its array shape, and company totals are included in details.

The current OpenAPI schema is available at http://127.0.0.1:5080/openapi/v1.json.

React and TypeScript frontend → self-hosted ASP.NET Core Web API → verified AutoCount SQL Server read access and/or isolated AutoCount SDK adapter.

The frontend calls a product-focused HTTP contract. The self-hosted API owns authorization, branch mapping, request validation, timestamping, and translation from AutoCount records into the inventory model. Keep database and SDK connectivity behind separate data-access interfaces.

If the dealer confirms that the relevant AutoCount 2.2 SDK components require .NET Framework 4.8, host those components in a compatible Windows process with a narrowly scoped, authenticated internal interface. Confirm redistributable assemblies, platform architecture, licensing, supported hosting, and concurrency limits before choosing an adapter design.

## Proposed internal API contract

These routes belong to SLH Smart Stock. All operations are read-only GET requests. Encode item codes, search terms and barcodes as URL query parameters. Trim surrounding whitespace and preserve the rest of every barcode as a string.

| Path | Parameters | Response data |
| --- | --- | --- |
| `/api/health` | None | `ConnectionStatus` with `connected`, UTC `checkedAt`, and `source: "api"` |
| `/api/branches` | None | Ordered `Branch[]` with application codes and display names |
| `/api/products/search` | `q`, `includeInactive`, `hideMarked`, `page`, `pageSize` | `SearchPage` containing summaries, match types and matched UOMs |
| `/api/products/by-barcode` | `barcode`, `includeInactive`, `hideMarked`, `page`, `pageSize` | `SearchPage` including all matching product identities through pagination |
| `/api/products/details` | `itemCode` | `ProductDetails` with classifications, UOMs, barcodes, prices, balances, and successful retrieval timestamp |
| `/api/products/stock` | `itemCode` | `BranchStockBalance[]` |
| `/api/products/prices` | `itemCode` | `SellingPrice[]` |

Responses follow `src/models/inventory.ts`. A successful response is `{ "data": ..., "retrievedAt": "<ISO 8601 UTC>" }`. The details payload also includes its own `retrievedAt` with the time the snapshot was successfully retrieved. Keep timestamps tied to the server read. Emit `Cache-Control: no-store` on inventory responses. Monetary values, conversion rates and quantities are signed decimal strings as applicable.

Use HTTP 200 with an empty list and zero count for an unmatched search or barcode, 400 for invalid input, 404 for a missing item requested by details/stock/prices, 429 for throttling, and 503 when the backend cannot retrieve inventory. Apply appropriate authorization status codes when production access controls are implemented. Errors use `{ "error": { "code": "...", "message": "..." } }`. Keep server internals and database errors in private logs.

Page numbering starts at 1. Apply a maximum page size of 50 and stable ordering. Return `items`, `total`, `page`, `pageSize`, and the global unpaginated `exactBarcodeCount`. Return rank and `matchedUoms` per product. Rank exact barcodes first, then exact codes and keyword matches. Exact lookups can reveal hidden or inactive products, including ambiguous matches, with status and description preserved.

## Mapping and reconciliation

- **Products:** item code, description, active flag, base UOM and optional image URL. Return Item Group, Item Type, Item Brand, Item Category and Item Class independently with nullable labels.
- **UOM and barcode:** obtain each configured UOM, base indicator, positive conversion factor to base UOM and all associated barcodes. Confirm packaging levels, barcode aliases, duplicate behavior and leading-zero storage with the dealer. Return the matched UOM names in search responses.
- **Stock:** return current committed stock in the base UOM per configured application branch. Include verified zero balances. Omit an unavailable branch quantity so the UI can flag an incomplete total. Compare at matching cutoffs with AutoCount's stock enquiry for positive, zero, negative, fractional, multi-UOM and weighted items. Confirm document statuses, opening balances, location exclusions, and whatever stock or availability distinctions affect these reports.
- **Prices:** obtain configured selling values per UOM and price level with the applicable branch context and precision. Use `branchCode: null` for a company default. For the same level and UOM, a branch value overrides the company value. Determine how AutoCount represents tier scope, default levels, customer prices, effective dates, tax and currency before exposing them. The browser never derives prices from conversions or displays purchase costs.
- **Branch mapping:** return internal app codes in display order DM (Demit), PH (Pasir Hor), WB (Wakaf Bharu), TJ (Tunjong), then any future configured branches. Map each application branch to verified AutoCount inventory locations or branch databases on the server. Confirm how inter-branch locations, transfers in transit, and offline point-of-sale synchronization are represented.

Use C# `decimal` for money and quantities. If a coherent details snapshot cannot be obtained, fail the details request or explicitly model partial availability with a compatible contract change. A successful read reflects committed records available to the connected database, including its current synchronization state.

## Dealer verification and production controls

- Confirm the supported read path and versions, actual source fields, correct report reconciliation, SDK compatibility, and licensing or deployment constraints.
- Establish protected HTTPS, authentication and network access controls before exposing real inventory. Prefer same-origin hosting or explicitly configured CORS for a dedicated approved frontend origin.
- Keep SQL Server private. Use a scoped read-only SQL or SDK identity, parameterized statements, bounded pages, cancellation, timeouts, and sensitive-data-safe logging. Validate every filter and identifier. Keep secrets in server-side storage.
- Verify separate branch security and mapping, performance, connection error handling, and timestamp semantics against representative data before enabling the API mode for staff.

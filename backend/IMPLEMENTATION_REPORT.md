# Phase 2.1 implementation and testing report

Current direction, 16 December 2026. The published GitHub Pages application is the baseline. Local development and production previews use the same frontend catalog, defaults, hash routes and labels. Start-Local.ps1 builds and previews this application on port 5175. The old Start-FrontendApi.ps1 forwards to that command. The C# API and its tests remain future integration work. Earlier API-mode instructions below record the previous phase.

The revised baseline passed 35 frontend tests, 26 backend tests, type checking, linting, frontend build and backend Release publish. With C# stopped, a clean Chromium comparison confirmed matching local and published badges, status, Baygon description, classifications, prices, stock, snapshot date and settings. Barcode lookup, hash-route reload, four printable labels and PWA readiness also passed. Neither app issued API requests. Physical phone verification remains pending.


Prepared 15 December 2026 for S.L.HIN ENTERPRISE SDN. BHD.

## Delivered API

A separate ASP.NET Core Web API now runs under backend/SlhSmartStock.Api. It targets .NET 10 LTS and provides the seven GET endpoints in the internal contract. The existing React application can query it through AutoCountApiProvider.

The endpoints cover provider health, branches, product searches, exact barcode searches, product details, branch stock, and configured prices. Responses use the existing data and retrievedAt envelope. Errors use an error object with a code and a user-facing message. OpenAPI documents the routes, query parameters, success responses, error shapes and decimal-string fields.

The host binds to http://127.0.0.1:5080 by default. It requires the development or automated testing environment and rejects remote client addresses. CORS accepts the explicitly configured local frontend origins and GET requests. Responses use Cache-Control no-store.

## Provider and fixture architecture

IInventoryProvider defines the backend read boundary. MockInventoryProvider loads an embedded catalog exported from the current frontend fixtures. The catalog contains 18 fictional products plus the approved Baygon snapshot. A frontend test compares the exported JSON with the current fixtures.

The adapter uses C# decimal for amounts, conversion rates, stock, equivalents and totals. Decimal values are serialized as strings, preserving the frontend contract. Classification nulls remain null, and absent optional fields are omitted. Search uses stable ranking, cancellation, bounded pages, exact barcode strings, active-item filtering and the independent XXXXX rule.

SqlServerInventoryProvider references Microsoft.Data.SqlClient and returns mapping_unverified with HTTP 503 on all inventory operations. It contains a connection-options preparation boundary and opens no connection. SQL mappings, stock rules, SDK calls and dealer-approved data sources remain to be verified.

Future SDK components requiring .NET Framework 4.8 remain a separate integration boundary. The discovery plan documents the information and authorization needed for that work.

## Baygon reference fixture

Item 1443 retains the description BAYGON COCKROACH CONTROL 570MLX24 and the source label AutoCount 2.2 Snapshot dated 15 December 2026.

| UOM | Barcode | Conversion to TIN | Selling price |
| --- | --- | ---: | ---: |
| TIN | 9555222602057 | 1 | RM 16.30 |
| PETI | 249555222602057 | 24 | RM 378.00 |

| Branch | Reported PETI | Reported TIN | Base TIN |
| --- | ---: | ---: | ---: |
| DM | 12 | 17 | 305 |
| PH | 1 | 11 | 35 |
| WB | 4 | 9 | 105 |
| TJ | 6 | 4 | 148 |
| Company | 23 | 41 | 593 |

Reported UOM counts remain separate from calculated equivalents. Details include stockTotal, and the existing stock route retains its branch array. The successful retrieval timestamp changes on refresh while the original snapshot date stays visible.

## Frontend behavior

The environment selects frontend mock, backend API mock, or the currently unavailable future AutoCount integration. The legacy api setting remains an alias for api-mock. Header, settings and connection indicators distinguish frontend and backend data modes.

Backend health reports source=api, dataMode=mock and the provider name. The client validates this mode before reporting a successful connection. Future autocount mode returns a clear unavailable error pending implementation.

GitHub Pages builds continue forcing the frontend fixtures. The public deployment workflow uses no local C# backend address. Its hash routing, scanner, manifest and scoped service worker remain functional.

## Files created and changed

- backend/SlhSmartStock.Api contains endpoint validation, OpenAPI metadata, typed models, JSON decimal conversion, provider implementations, fixtures, safe configuration and launch settings.
- backend/SlhSmartStock.Api.Tests contains the ASP.NET Core HTTP integration suite.
- scripts/Start-ApiMock.ps1 and scripts/Start-FrontendApi.ps1 start the local processes using installed or existing portable runtimes.
- scripts/export-backend-fixtures.mjs regenerates the embedded catalog.
- tests/backend-contract.test.ts checks fixture alignment, provider selection and mode validation.
- Frontend models, provider configuration, health validation, labels and settings were updated for the local API.
- README.md, PROJECT_PLAN.md, AUTOCOUNT_INTEGRATION.md and AGENTS.md were updated.
- backend/README.md documents installation, startup, settings, endpoints and response models.
- backend/DATABASE_DISCOVERY_PLAN.md prepares the later authorized read-only discovery session.
- .gitignore excludes backend build output, local override files and development certificates.

## Tools and dependencies

This workstation lacked dotnet on PATH. A portable .NET 10.0.405 SDK was downloaded from Microsoft's release metadata, verified against its published SHA-512 checksum and installed beneath LOCALAPPDATA/SLHSmartStockTooling/dotnet. The project targets .NET 10 LTS. [Microsoft support policy](https://dotnet.microsoft.com/en-us/platform/support/policy)

Backend dependencies are Microsoft.AspNetCore.OpenApi 10.0.16, Microsoft.Data.SqlClient 8.0.0 and Microsoft.Bcl.Cryptography 10.0.16. Test dependencies include Microsoft.AspNetCore.Mvc.Testing 10.0.16, Microsoft.NET.Test.Sdk 18.13.0, xUnit 2.9.3 and its Visual Studio runner.

Restore flagged the transitive Microsoft.Bcl.Cryptography 10.0.15 dependency. An explicit reference to patched 10.0.16 resolved the advisory. The final backend transitive package scan reported no known vulnerable packages. [Microsoft advisory](https://github.com/advisories/GHSA-jhxf-6qff-p2jg)

## Actual verification

The follow-up local proxy integration was verified after the user confirmed the two environments. Vite forwards local /api requests to C# while Pages continues using frontend fixtures. The frontend suite now has 35 passing tests across five files, including proxy scope tests. Backend tests remain at 26 passing cases. Type checking, linting and the production build passed.

With the C# process stopped, the local proxy returned a structured unavailable response with HTTP 503. During that same period, a clean Chromium session successfully searched Baygon and tested both barcode streams, prices, stock and date on the published GitHub site. The C# process was then restarted. Physical phone testing remains pending user results.

| Check | Result |
| --- | --- |
| Frontend automated tests | 35 passed across five files |
| Backend HTTP integration tests | 26 passed |
| TypeScript strict checking | Passed |
| ESLint | Passed after adding explicit Node imports to the fixture export script |
| Frontend production build | Passed |
| Backend Release build and publish | Passed |
| GitHub Pages build with API environment variables present | Passed and continued selecting frontend fixtures |
| Pages browser regression check | Frontend mock label, barcode lookup, scanner reload and virtual camera, printed labels, skip link, manifest/icons, scoped service worker and offline route passed |
| Backend package vulnerability scan, including transitive packages | No known vulnerable packages reported |
| Browser connected to the running C# API | Both Baygon barcode queries highlighted their UOM, prices and stock matched, snapshot date remained visible |
| Browser refresh behavior | Manual and five-second timed refresh retrieved new successful timestamps |
| Real backend failure simulation | A configured HTTP 503 preserved displayed stock with stale feedback, and retry recovered after provider restoration |
| API frontend responsive checks | 320, 390, 768 and 1440 pixel widths passed |

The backend suite covers keyword searches, exact codes, barcode values including a leading zero, duplicate barcode counts across pages, filters, all four branches, reported quantities, totals, price levels, null classifications, negative and fractional stock, timestamps, input validation, encoded special characters, CORS, OpenAPI and cancellation. It also verifies unavailable SQL mode and service failures.

The real browser test identified a serialization mismatch during development. decimalPlaces was initially sent as null, which the existing formatter rejected. The API now omits this optional property when unavailable, and a test asserts that response shape.

Browser checks used automation. Physical Android and iPhone testing remains pending user verification.

## Run the implementation

From the repository root, open two PowerShell terminals.

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File ./scripts/Start-ApiMock.ps1
```

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File ./scripts/Start-FrontendApi.ps1
```

Open http://127.0.0.1:5175/ and search 1443. Inspect the API document at http://127.0.0.1:5080/openapi/v1.json. Both servers were started locally for verification. Stop them with Ctrl+C in their terminal sessions when finished.

## Outstanding integration requirements

The SQL provider requires verified database and source mappings, branch/location configuration, supported stock rules, pricing semantics, SDK compatibility and report reconciliation. The authorized discovery plan prepares those checks. Future credentials belong in backend environment variables or protected secret storage.

Production access requires authentication, network restrictions, HTTPS, approved read-only permissions, bounded parameterized queries, timeouts, cancellation and monitoring. The current API is scoped to local mock-data development.

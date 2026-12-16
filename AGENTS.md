# Repository instructions

## Scope

SLH Smart Stock is an inventory enquiry app for S.L.HIN ENTERPRISE SDN. BHD. Phase 2.1 adds a local C# mock API to Product Enquiry and Stock Balance. The approved Baygon fixture is a dated snapshot. Keep current changes within the requested scope.

## Technology and conventions

- Use React, strict TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Lucide, and ZXing Browser. Use the project's native controls and reusable components where suitable.
- Keep routing, product features, providers, models, fixtures, and styles separate. Support dynamic branches and UOMs through the data provider.
- Preserve codes and barcodes as strings. Use decimal strings at the API boundary and decimal-safe calculations for equivalents, currency, and totals.
- Treat missing values separately from zero. Display negative stock and sum only base-unit quantities. Keep sample pricing and stock visibly fictional.

## Integration boundaries

- Keep mock and API modes independent. API errors may preserve and label the last successful data as stale. Never silently substitute mock inventory.
- Do not use Inistate, Firebase, Supabase, hosted database subscriptions, synchronization platforms, or paid providers for this project.
- Do not invent AutoCount schemas, SDK methods, or official endpoints. Validate mapping and stock calculations with the dealer.
- Preserve read-only operation. Never issue direct SQL writes against AutoCount. Future inventory postings require a verified and supported integration path.
- Keep credentials on the backend and live data out of service worker caches, offline storage, and public unauthenticated deployments.

## Verification

The backend uses .NET 10 LTS and Microsoft.Data.SqlClient behind IInventoryProvider. SqlServerInventoryProvider remains unavailable until authorized discovery verifies mappings. Keep any .NET Framework SDK adapter separate. Development API access stays on loopback with approved local CORS origins.

The published GitHub Pages application is the product baseline. Local development and production builds must use the same frontend fixtures, defaults, hash routing, screens and labels. Historical API environment variables must not change the standard application's data source.

Keep the C# API as separately testable future integration work. The standard local app must match the published app and run while C# is stopped. Any future backend-dependent feature needs a deployment design that works for the published app. Public tunnels, public backend exposure and cloud services are outside the authorized scope.

Backend fixture changes should originate in the frontend fixtures. Regenerate the embedded catalog with node scripts/export-backend-fixtures.mjs and run the fixture parity test.

Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` before completion. Cover business logic regressions with focused tests. Test physical barcode scans on Android Chrome and iPhone Safari over trusted HTTPS before claiming device verification.

Add later modules through feature routes and shared provider contracts. Keep an AutoCount SDK adapter separate from the general API and browser client.

Also run dotnet test backend/SlhSmartStock.Api.Tests -c Release and a Release backend publish. Keep bin, obj, TestResults, backend artifacts and appsettings*.local.json out of Git. Record actual results and distinguish browser simulations from physical device testing.

# SLH Smart Stock project plan

Current direction, 16 December 2026. The published GitHub Pages application is the baseline. Local development and production previews use the same frontend catalog, defaults, hash routes and labels. Start-Local.ps1 builds and previews this application on port 5175. The old Start-FrontendApi.ps1 forwards to that command. The C# API and its tests remain future integration work. Earlier API-mode instructions below record the previous phase.

Baseline verification passed with 35 frontend tests, 26 backend tests, type checking, linting, frontend build and backend Release publish. A clean browser comparison with C# stopped found matching local and published product details, status labels, settings, barcode lookup, hash-route reload and PWA readiness.


## Current phase

Phase 2.1 provides a self-hosted C# mock API for Product Enquiry and Stock Balance, alongside the existing frontend catalog and approved dated Baygon snapshot.

## Completed

- .NET 10 LTS API with the seven documented GET routes, OpenAPI, decimal-string models, structured validation and errors, retrieval timestamps, and embedded matching fixtures.
- Backend provider interface, working mock provider, and unavailable SQL Server provider pending verified AutoCount mappings.
- Local API frontend mode, distinct data-source labels, and startup scripts for both processes.
- Backend HTTP integration tests, frontend fixture parity checks, and a read-only database discovery plan.

- Responsive enquiry and compact keyboard-friendly search with exact barcode and item-code ranking, debounce, cancellation and pagination.
- Continuous ZXing camera scanning with rear-facing preference, optional device controls and cleanup on exit or successful scan.
- Product classification, multiple UOMs and barcodes, per-branch price overrides, additional price levels, stock equivalents, and company-wide totals.
- Configurable inactive and XXXXX filters, timestamps, background-aware refresh, offline states, retry, and stale inventory feedback.
- Replaceable mock and HTTP providers, a production PWA shell, and an initial automated test suite.
- Windows startup script for mock-mode HTTPS on a single private Wi-Fi address, limited to its subnet, with a public development CA certificate for phones and setup instructions.
- Printable mock barcode labels for EAN-13, EAN-8, Code 128, and ITF-14, with tests for product and UOM matches.

## Technical decisions

The user confirmed two independent environments. GitHub Pages uses frontend fixtures for phone tests. Local API development uses the C# mock backend through a loopback Vite proxy configured by environment variables. Company-server deployment and AutoCount connectivity remain future phases.

Phase 2.1 actual checks passed with 35 frontend tests, 26 backend HTTP tests, TypeScript, lint, frontend build and backend Release publish. A browser connected through the local proxy to C# verified Baygon, refresh, failure, stale feedback and retry. The published GitHub app also passed Baygon checks while C# was stopped. See [the implementation report](backend/IMPLEMENTATION_REPORT.md).

- Query the active provider through TanStack Query and keep only transient inventory in query memory.
- Represent money and stock as decimal strings across the proposed API. Calculate derived quantities with decimal.js.
- Retrieve a single details payload with prices and balances for the current product. Keep branch metadata and health as separate queries.
- Display an initial sample product in mock mode for first-use exploration.
- Use native form elements and reusable components with Tailwind CSS. Lazy-load the scanner and settings routes.

## Phase 1.1 verification

- 22 automated tests passed. Type checking, linting, and the production build passed.
- Chromium on localhost opened and released a virtual camera through the browser's MediaDevices API. Separate automated video-stream checks decoded all four generated labels and matched their UOMs. The labels printed on one A4 page, and the page fit the tested mobile and desktop widths.
- A TLS client verified the Wi-Fi server's certificate against the exported CA and the selected IP. Physical phone trust and scanning remain to be checked by the user.

## Outstanding

The user-approved Baygon snapshot is now included in the GitHub Pages mock catalog for phone testing. Both barcode mappings and reported stock totals are covered by automated tests.

- Verify physical barcode scanning on Android Chrome and iPhone Safari with trusted HTTPS. Record user-confirmed results for all four printed formats. Desktop browser automation and TLS checks do not count as physical device results.
- Confirm AutoCount source fields, branch location mappings, pricing semantics, stock rules, and SDK compatibility with the AutoCount dealer.
- Implement the verified read-only AutoCount adapter, reconcile its numbers to AutoCount reports, and establish authentication and network controls before pilot use with live data.

## Later modules

Stock Take, Negative Stock, Stock Adjustment, Stock Transfer, Purchasing, Sales Dashboard, and Inventory Reports.

# SLH Smart Stock project plan

## Current phase

Phase 1.1 prepares the existing Product Enquiry and Stock Balance app for physical phone testing with fictional inventory for S.L.HIN ENTERPRISE SDN. BHD.

## Completed

- Responsive enquiry and compact keyboard-friendly search with exact barcode and item-code ranking, debounce, cancellation and pagination.
- Continuous ZXing camera scanning with rear-facing preference, optional device controls and cleanup on exit or successful scan.
- Product classification, multiple UOMs and barcodes, per-branch price overrides, additional price levels, stock equivalents, and company-wide totals.
- Configurable inactive and XXXXX filters, timestamps, background-aware refresh, offline states, retry, and stale inventory feedback.
- Replaceable mock and HTTP providers, a production PWA shell, and an initial automated test suite.
- Windows startup script for mock-mode HTTPS on a single private Wi-Fi address, limited to its subnet, with a public development CA certificate for phones and setup instructions.
- Printable mock barcode labels for EAN-13, EAN-8, Code 128, and ITF-14, with tests for product and UOM matches.

## Technical decisions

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
- Implement and verify the self-hosted read-only backend, reconcile its numbers to AutoCount reports, and establish authentication and network controls before pilot use with live data.

## Later modules

Stock Take, Negative Stock, Stock Adjustment, Stock Transfer, Purchasing, Sales Dashboard, and Inventory Reports.

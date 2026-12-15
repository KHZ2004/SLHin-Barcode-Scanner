# Authorized read-only AutoCount discovery plan

This plan is prepared for a later authorized session. Phase 2.1 performs no company database access.

## Inputs to obtain

Identify the database owner and AutoCount dealer contact. Obtain the authorized scope, environment and company database, server and instance, port, approved network path, TLS certificate expectations, authentication method, and a least-privilege read-only identity. Supply any credentials through backend secret storage.

Record AutoCount 2.2 patch level, SQL Server version, branch architecture, stock enquiry report settings, configured UOMs and price levels, and whether the supported SDK is required. Confirm SDK platform, .NET Framework 4.8 compatibility, deployment licensing, and concurrency restrictions with the dealer.

## Discovery session

1. Start with the authorized read-only connection and verify the connected company database with the owner. Agree on query timeouts, row limits, and an off-peak window or approved restored copy.
2. Inspect SQL Server system metadata for available schemas, tables, views, columns, types, keys, and relationships. Use an explicitly approved metadata scope. Document observed names and types in a mapping worksheet.
3. Ask the dealer to identify supported sources for item identity, descriptions, active status, the five classifications, UOM conversion rates, barcode associations, selling price levels, and locations. Record null and leading-zero semantics.
4. Establish how application branches map to inventory locations or separate company databases. Confirm included and excluded locations, transfers in transit, and offline POS synchronization.
5. Establish the authoritative stock enquiry rules from the dealer and official reports. Verify document states, cutoffs, batches, weighted items, and any distinction between physical, available, and committed stock. Record the supported query or SDK approach after verification.
6. Retrieve a small authorized sample through parameterized bounded reads. Include item 1443 and examples of multiple UOMs, duplicate barcodes, missing classifications, inactive and XXXXX items, fractions, zero and negative balances.
7. Compare per-branch and company totals with AutoCount reports at matching cutoffs. Preserve reported packaging quantities separately from converted equivalents. Verify configured prices and tax, currency, and branch scope.
8. Review execution plans and indexes with the administrator for approved searches. Avoid schema changes during discovery. Test cancellation, timeout and unavailability behavior against the approved test environment.

## Required evidence and exit criteria

Keep a worksheet listing each application field, observed source and type, transformation, null behavior, branch scope, sample verification and dealer approval. Keep sensitive evidence in an approved private location.

Implementation of SqlServerInventoryProvider requires confirmed mappings, verified decimal and timestamp behavior, branch reconciliation, an approved query or SDK design, bounded parameterized reads, and passing integration tests. A separate production gate requires authentication, network controls, HTTPS and protected secrets.

All discovery reads are limited to the authorized scope. Database writes and inventory posting require their own supported integration design and authorization.

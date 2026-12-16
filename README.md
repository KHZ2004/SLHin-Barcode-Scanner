# SLH Smart Stock

SLH Smart Stock is a mobile-first product enquiry and branch stock application for S.L.HIN ENTERPRISE SDN. BHD. Version 1.0 uses 18 sample products with fictional item codes, selling prices, stock balances, and classification data.

## Run locally

For the C# backend workflow, see [Run with the local C# API](#run-with-the-local-c-api).

Install Node.js 22.12 or newer LTS and npm. From the project directory run:

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. On Windows, use `npm.cmd` if your PowerShell execution policy blocks `npm.ps1`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm test` | Run the Vitest suite |
| `npm run typecheck` | Check the TypeScript project in strict mode |
| `npm run lint` | Run ESLint |
| `npm run build` | Type-check and build the production app into `dist/` |
| `npm run preview` | Preview the built app locally, including the service worker |

## Run with the local C# API

Phase 2.1 adds a separate ASP.NET Core backend targeting .NET 10 LTS. Install the .NET 10 SDK, then run scripts/Start-ApiMock.ps1 and scripts/Start-FrontendApi.ps1 in separate PowerShell terminals. On systems with scripts disabled, invoke each using powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File followed by its path.

Open http://127.0.0.1:5175/. The badge shows Backend mock. The backend listens on http://127.0.0.1:5080, and its OpenAPI document is at http://127.0.0.1:5080/openapi/v1.json. The scripts detect this workstation's portable runtimes and tools on PATH. Stop an older server using port 5175 before starting the API frontend.

VITE_INVENTORY_MODE supports mock for browser fixtures, api-mock for the C# mock API, and autocount for the currently unavailable future integration. The legacy api value remains an alias for api-mock. For local API mode leave VITE_INVENTORY_API_BASE_URL empty and restart Vite. Vite forwards /api requests to SLH_DEV_API_TARGET, defaulting to http://127.0.0.1:5080, and binds the API frontend to loopback. An explicit VITE_INVENTORY_API_BASE_URL can also select direct local API requests using the approved CORS configuration.

The environments stay independent. GitHub Pages builds always select frontend fixtures for mobile UI and physical scanner testing. Local API development exercises React communication with the C# mock backend. The Pages app continues working when that backend is stopped.

See [backend setup and API contract](backend/README.md) for installation, startup, secret configuration, tests and failure simulation. The [database discovery plan](backend/DATABASE_DISCOVERY_PLAN.md) describes later authorized read-only work.

## Use the enquiry

Search by description, item code, or barcode. Type keywords in any order, press Enter to submit, or wait briefly for results. USB and Bluetooth keyboard-mode scanners can type into the same field. The default sample opens Gula Prai on the first visit to the mock enquiry. Branch-level price overrides can be inspected by selecting a price branch. Expand a selling unit to see its barcodes and configured additional price levels.

| Sample input | Expected result |
| --- | --- |
| `gula prai` or `DEMO001` | Gula Prai with 8,412 PCS total |
| `2002900000126` | Gula Prai with CTN highlighted, EAN-13 |
| `029000010017` | Gula Prai with PCS highlighted, UPC-A including its leading zero |
| `10002900000125` | Gula Prai with CTN highlighted, ITF-14 |
| `2002900000607` | Two sample barcode matches for deliberate ambiguity |
| `mineral water` | Multiple description matches |
| `DEMO014` | Weighted inventory including fractional and negative stock |
| `DEMO017` | Exact lookup of an inactive product |

Settings persist on the current browser. They control inactive search results, the separate XXXXX description filter, and the open product refresh interval. The default refresh is 15 seconds. Stock totals sum the configured branches in the base UOM. Equivalent quantities and packaging breakdowns are derived from that same stock balance.

### AutoCount snapshot for barcode testing

The supplied Baygon item 1443 snapshot is included in the mock catalog and GitHub Pages build for testing. Its source file is `src/mocks/baygon-snapshot.json`. Search for `1443` or `BAYGON`, or scan `9555222602057` (TIN) or `249555222602057` (PETI). The product displays the AutoCount snapshot date of 15 December 2026 and the original reported stock counts, including the company total of 593 TIN. Refresh reads this fixed snapshot through the mock provider.

## Scan with a phone camera

The scanner reads video frames continuously using ZXing and the browser MediaDevices API. Supported formats are EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, and ITF including ITF-14. The scanner passes the exact text supplied by the decoder to the provider. Camera switching, torch, autofocus, zoom, and vibration depend on what the device and browser expose. [ZXing Browser](https://github.com/zxing-js/browser) · [MDN camera access](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)

### Start the private Wi-Fi server on Windows

1. Connect the Windows computer and phone to the same trusted Wi-Fi network. From the project directory, run the script in a separate PowerShell process. The execution policy applies to that process. The script uses npm on PATH or the project's existing portable Node.js installation and installs the locked dependencies when needed.

   ```powershell
   powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\scripts\Start-MobileTest.ps1
   ```

2. Read the `Phone URL` printed by the script. To identify the same address yourself, run `Get-NetIPConfiguration -InterfaceAlias 'Wi-Fi'` and read `IPv4Address`. If your adapter is named differently, pass `-InterfaceAlias '<adapter name>'`. If port 5173 is in use, pass `-Port 5176` and use the updated URL.
3. Leave the terminal running. The server binds to the selected private IPv4 address, accepts connections from its Wi-Fi subnet, uses HTTPS with a certificate issued for that IP, and forces mock inventory. Run the same script after a Wi-Fi IP change to issue a matching server certificate. Stop the server with Ctrl+C. Leave router port forwarding off.

### Trust the local development certificate

The script stores the development CA private key as non-exportable in your Windows user certificate store. It prints the path and SHA-256 hash of the public `SLH-Mobile-Test-Root.cer` file. Transfer that public file to a phone you control using a trusted method, such as USB on Android or an attachment sent to yourself through an existing trusted channel on iPhone. Keep private keys and PFX files on the development computer. The same public root works on subsequent runs until the script renews it.

- **Android Chrome:** Open Settings and search for **Install a certificate**. Choose **CA certificate** under **Encryption & credentials**, select the `.cer` file, and confirm. The path varies by manufacturer and managed devices can restrict user CAs. Fully close and reopen Chrome after installation if the old warning persists. [Google Pixel certificate settings](https://support.google.com/pixelphone/answer/2844832) · [Local development CA guidance](https://github.com/FiloSottile/mkcert#mobile-devices)
- **iPhone Safari:** Open the certificate attachment to download its profile. In **Settings → Profile Downloaded**, install the profile. Then open **Settings → General → About → Certificate Trust Settings** and enable full trust for **SLH Smart Stock Mobile Test Root**. [Apple certificate trust instructions](https://support.apple.com/en-us/102390)

Open the exact printed **https://** address in Chrome or Safari. Confirm the app opens without a certificate warning. A plain HTTP LAN URL cannot provide camera access. If you see a warning, check that the installed root matches the printed hash and that both devices have the correct clock. You can remove this root from the phone after testing. [MDN secure camera requirements](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)

### Check connectivity and scan the labels

If the phone times out, check for guest Wi-Fi or client isolation and confirm it is on the same subnet. Windows Firewall should remain enabled. If a firewall rule is needed and you manage the computer, allow TCP to the printed port on the Wi-Fi interface from the phone's IPv4 address. For example, use an elevated PowerShell and replace the two sample addresses and the port. `Get-NetConnectionProfile -InterfaceAlias 'Wi-Fi'` shows the active profile. The address and interface scope apply on both Private and Public profiles.

```powershell
$pcIp = '192.168.0.172'
$phoneIp = '192.168.0.150'
New-NetFirewallRule -Name 'SLH-MobileTest' -DisplayName 'SLH Smart Stock mobile test' `
  -Direction Inbound -Action Allow -Protocol TCP -LocalPort 5173 `
  -LocalAddress $pcIp -RemoteAddress $phoneIp -InterfaceAlias 'Wi-Fi' -Profile Private,Public
```

Remove that temporary rule after testing with `Remove-NetFirewallRule -Name 'SLH-MobileTest'`. If the network or firewall is managed, ask the administrator about allowing the specific connection.

1. Open **Settings → Printable barcode test labels** in mock mode, or open `/barcode-test` directly. On the computer you can use the normal localhost development server for printing. Select **Print labels** and print at 100% on white paper with browser headers and footers disabled. The page includes EAN-13, EAN-8, Code 128, and ITF-14.
2. On the phone, open the printed server URL, select **Scan Barcode**, and grant the browser's camera permission. If access was previously denied, update the site's Camera permission in Chrome or Safari settings and try again.
3. Scan one label at a time. Compare the description, item code, and decoded value with the label. In **Selling Prices**, verify that the expected UOM is highlighted. The Gula Prai labels exercise **PCS**, **PACK**, and **CTN**. The Spritzer label exercises **BTL**.
4. Use **Scan Again** between labels. Also check camera cleanup when leaving the scanner, switching apps, and completing a scan. Try torch and camera switching where supported. Record the phone model, OS, browser version, and outcome per label.

Automated browser checks and physical phone tests are separate. Physical Android and iPhone results are pending.

## Configuration

Copy `.env.example` to `.env.local` and restart Vite after editing it. Vite embeds these values in the browser bundle. Keep credentials on the future backend.

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_INVENTORY_MODE` | `mock` | `mock` for browser fixtures, `api-mock` (or legacy `api`) for the local backend, `autocount` for the currently unavailable future integration |
| `VITE_INVENTORY_API_BASE_URL` | Empty | Same-origin by default. For a separate API origin, set its HTTPS base URL without the `/api` suffix |
| `VITE_INVENTORY_REFRESH_SECONDS` | `15` | Initial open product refresh interval. Use 0 to disable or a value of at least 5 |
| `VITE_MOCK_LATENCY_MS` | `240` | Simulated provider delay in milliseconds |
| `VITE_MOCK_FAILURE` | `false` | Set `true` to exercise unavailable-service and retry states |

## Build and install

The app uses React, strict TypeScript, Vite, Tailwind CSS, Lucide React, React Router, TanStack Query, ZXing, and decimal.js. The print page uses bwip-js to generate barcode vectors locally. Vitest and ESLint provide the project checks.

Publish the built directory on a static host configured to serve `index.html` for application routes such as `/scanner` and `/settings`. Route `/api/*` to the future backend in API mode. Serve `sw.js` with revalidation so updates are detected. The manifest provides standalone installation and temporary SLH icons. Use the browser's install menu where supported. On iPhone Safari, use **Share → Add to Home Screen**. The service worker caches the application shell and its static assets. Live inventory stays in the active application's query memory only. Previously fetched stock is marked stale on refresh or connection failure.

### Deploy the mock demo to GitHub Pages

1. Commit the complete project, including the `src/`, `public/`, and `tests/` folders and [the Pages workflow](.github/workflows/pages.yml). If uploading in a browser, verify that the repository shows the folders with their original structure.
2. In the GitHub repository, under **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.
3. On the **Actions** tab, run **Deploy mock app to GitHub Pages** on `main`. Later commits to `main` run the same workflow. Open the deployment URL when the run succeeds.

The workflow publishes the compiled mock app. Its asset paths use the Pages repository path, and routes such as `/#/scanner` also work on reload. Use the published HTTPS URL on your phone and grant camera access when opening the scanner. [Vite GitHub Pages deployment guide](https://vite.dev/guide/static-deploy#github-pages)

## Project structure

| Path | Responsibility |
| --- | --- |
| `src/pages`, `src/layouts`, `src/components` | Routes, navigation, and shared feedback |
| `src/features` | Enquiry search, product details, prices, stock, and camera lifecycle |
| `src/hooks`, `src/config` | Browser preferences, network state, and provider configuration |
| `src/models`, `src/providers`, `src/mocks` | Domain and API contracts, data providers, and fictional inventory |
| `src/utils`, `src/styles`, `src/pwa`, `public` | Decimal formatting, styles, service worker, and install assets |
| `tests` | Automated inventory, transport, and camera lifecycle tests |
| `scripts` | Windows PowerShell startup for private Wi-Fi HTTPS testing |
| `backend` | .NET API, providers, embedded fixtures, HTTP tests, and discovery plan |

## Integration and limitations

The HTTP provider communicates with the implemented local C# mock API. The SQL provider returns HTTP 503 pending verified mappings. Live rollout requires the verified adapter, access controls, stock report reconciliation, and physical phone testing. See [AutoCount integration](AUTOCOUNT_INTEGRATION.md) and the [project plan](PROJECT_PLAN.md).

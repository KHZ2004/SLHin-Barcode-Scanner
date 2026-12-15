$ErrorActionPreference = 'Stop'
$repository = Split-Path -Parent $PSScriptRoot
$portableNode = Join-Path $env:LOCALAPPDATA 'SLHSmartStockTooling/node-v22.16.0-win-x64'
if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) { $env:Path = "$portableNode;$env:Path" }
$previousMode = $env:VITE_INVENTORY_MODE
$previousUrl = $env:VITE_INVENTORY_API_BASE_URL
Push-Location $repository
try {
    $env:VITE_INVENTORY_MODE = 'api-mock'
    $env:VITE_INVENTORY_API_BASE_URL = 'http://127.0.0.1:5080'
    & npm.cmd run dev -- --host 127.0.0.1 --port 5175 --strictPort
    if ($LASTEXITCODE -ne 0) { throw 'Frontend API-mode development server failed.' }
} finally {
    $env:VITE_INVENTORY_MODE = $previousMode
    $env:VITE_INVENTORY_API_BASE_URL = $previousUrl
    Pop-Location
}

$ErrorActionPreference = 'Stop'
$repository = Split-Path -Parent $PSScriptRoot
$portableNode = Join-Path $env:LOCALAPPDATA 'SLHSmartStockTooling/node-v22.16.0-win-x64'
if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) { $env:Path = "$portableNode;$env:Path" }
Push-Location $repository
try {
    & npm.cmd run build -- --mode pages --base /
    if ($LASTEXITCODE -ne 0) { throw 'Local application build failed.' }
    & npm.cmd run preview -- --host 127.0.0.1 --port 5175 --strictPort
    if ($LASTEXITCODE -ne 0) { throw 'Local development server failed.' }
} finally {
    Pop-Location
}

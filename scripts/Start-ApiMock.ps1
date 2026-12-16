$ErrorActionPreference = 'Stop'
$repository = Split-Path -Parent $PSScriptRoot
$stockDotnet = Get-Command dotnet -ErrorAction SilentlyContinue
$portableDotnet = Join-Path $env:LOCALAPPDATA 'SLHSmartStockTooling/dotnet/dotnet.exe'
if (-not $stockDotnet -and -not (Test-Path -LiteralPath $portableDotnet)) {
    throw 'Install the .NET 10 SDK, then run this script again.'
}
$executable = if ($stockDotnet) { $stockDotnet.Source } else { $portableDotnet }
& $executable run --project (Join-Path $repository 'backend/SlhSmartStock.Api') --launch-profile LocalMock -- --Inventory:Provider=Mock
exit $LASTEXITCODE

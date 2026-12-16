# Compatibility entry point. The local app now follows the published app.
& (Join-Path $PSScriptRoot 'Start-Local.ps1')
exit $LASTEXITCODE

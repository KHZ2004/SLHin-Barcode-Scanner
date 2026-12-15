[CmdletBinding()]
param(
    [string]$InterfaceAlias = 'Wi-Fi',
    [ValidateRange(1024, 65535)]
    [int]$Port = 5173
)

$ErrorActionPreference = 'Stop'
$repository = Split-Path -Parent $PSScriptRoot
$addresses = @(Get-NetIPConfiguration -InterfaceAlias $InterfaceAlias |
    Where-Object { $_.NetAdapter.Status -eq 'Up' } |
    ForEach-Object { $_.IPv4Address } |
    Where-Object { $_.IPAddress -match '^(10\.|172\.(1[6-9]|2[0-9]|3[01])\.|192\.168\.)' })
if ($addresses.Count -ne 1) {
    throw "Expected one private IPv4 address on the active '$InterfaceAlias' adapter. Run Get-NetIPConfiguration and specify -InterfaceAlias."
}
$address = $addresses[0].IPAddress
$prefix = $addresses[0].PrefixLength

$portableNode = Join-Path $env:LOCALAPPDATA 'SLHSmartStockTooling\node-v22.16.0-win-x64'
$npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
if (-not $npm -and -not (Test-Path -LiteralPath (Join-Path $portableNode 'npm.cmd'))) {
    throw 'Install Node.js 22.12 or a newer supported LTS release and ensure npm.cmd is available.'
}

$directory = Join-Path $env:LOCALAPPDATA 'SLHSmartStockTooling\mobile-testing'
[void][IO.Directory]::CreateDirectory($directory)
$rootName = 'SLH Smart Stock Mobile Test Root'
$root = Get-ChildItem Cert:\CurrentUser\My | Where-Object {
    $_.FriendlyName -eq $rootName -and $_.HasPrivateKey -and $_.NotAfter -gt (Get-Date).AddDays(95)
} | Sort-Object NotAfter -Descending | Select-Object -First 1

if (-not $root) {
    $root = New-SelfSignedCertificate -Type Custom -Subject "CN=$rootName" -FriendlyName $rootName `
        -CertStoreLocation 'Cert:\CurrentUser\My' -KeyAlgorithm RSA -KeyLength 3072 `
        -HashAlgorithm SHA256 -KeyExportPolicy NonExportable -KeyUsage CertSign, CRLSign `
        -TextExtension '2.5.29.19={critical}{text}ca=1&pathlength=0' -NotAfter (Get-Date).AddYears(3)
}

$publicCertificate = Join-Path $directory 'SLH-Mobile-Test-Root.cer'
Export-Certificate -Cert $root -FilePath $publicCertificate -Force | Out-Null
$pfx = Join-Path $directory ([guid]::NewGuid().ToString('N') + '.pfx')
$password = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
$leaf = $null
$previousEnvironment = @{}
foreach ($name in 'Path', 'SLH_PHONE_HOST', 'SLH_PHONE_PREFIX', 'SLH_PHONE_TLS_PFX', 'SLH_PHONE_TLS_PASSWORD', 'VITE_INVENTORY_MODE', 'VITE_MOCK_FAILURE') {
    $previousEnvironment[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
}
Push-Location $repository
try {
    if (-not $npm) { $env:Path = "$portableNode;$env:Path" }
    if (-not (Test-Path -LiteralPath 'node_modules/vite')) {
        & npm.cmd ci
        if ($LASTEXITCODE -ne 0) { throw 'npm ci failed.' }
    }

    $leaf = New-SelfSignedCertificate -Type Custom -Subject "CN=$address" -Signer $root `
        -CertStoreLocation 'Cert:\CurrentUser\My' -KeyAlgorithm RSA -KeyLength 2048 `
        -HashAlgorithm SHA256 -KeyExportPolicy Exportable -KeyUsage DigitalSignature, KeyEncipherment `
        -TextExtension @("2.5.29.17={text}IPAddress=$address", '2.5.29.37={text}1.3.6.1.5.5.7.3.1') `
        -NotAfter (Get-Date).AddDays(90)
    $secret = ConvertTo-SecureString -String $password -AsPlainText -Force
    Export-PfxCertificate -Cert $leaf -FilePath $pfx -Password $secret `
        -ChainOption EndEntityCertOnly -CryptoAlgorithmOption AES256_SHA256 | Out-Null

    $env:SLH_PHONE_HOST = $address
    $env:SLH_PHONE_PREFIX = [string]$prefix
    $env:SLH_PHONE_TLS_PFX = $pfx
    $env:SLH_PHONE_TLS_PASSWORD = $password
    $env:VITE_INVENTORY_MODE = 'mock'
    $env:VITE_MOCK_FAILURE = 'false'
    Write-Host "Phone URL                   https://${address}:$Port/"
    Write-Host "Printable labels            https://${address}:$Port/barcode-test"
    Write-Host "Public root CA for phones   $publicCertificate"
    Write-Host "Root CA SHA-256             $((Get-FileHash -LiteralPath $publicCertificate -Algorithm SHA256).Hash)"
    Write-Host "Wi-Fi interface             $InterfaceAlias"
    & npm.cmd run dev -- --port $Port
    if ($LASTEXITCODE -ne 0) { throw "Vite exited with code $LASTEXITCODE." }
} finally {
    foreach ($name in $previousEnvironment.Keys) {
        [Environment]::SetEnvironmentVariable($name, $previousEnvironment[$name], 'Process')
    }
    if (Test-Path -LiteralPath $pfx) { Remove-Item -LiteralPath $pfx -Force }
    if ($leaf) { Remove-Item -LiteralPath ('Cert:\CurrentUser\My\' + $leaf.Thumbprint) -DeleteKey }
    Pop-Location
}

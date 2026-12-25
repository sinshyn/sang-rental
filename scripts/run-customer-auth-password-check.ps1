$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$secretPath = Join-Path $env:APPDATA 'Microsoft/UserSecrets/SangRental-Api-development/secrets.json'
$secrets = Get-Content -Raw -LiteralPath $secretPath | ConvertFrom-Json
$connection = [System.Data.Common.DbConnectionStringBuilder]::new()
$connection.set_ConnectionString($secrets.'ConnectionStrings:SangRental')
if ($connection['data source'] -notin @('localhost,1436', '127.0.0.1,1436', 'tcp:127.0.0.1,1436')) { throw 'Unexpected database host.' }
$connection['data source'] = 'tcp:127.0.0.1,1436'
$connection['initial catalog'] = 'sangtest'
$env:ConnectionStrings__SangRental = $connection.get_ConnectionString()
$env:CustomerIdentity__Enabled = 'true'
$env:CustomerIdentity__ConfirmationPage = 'https://localhost:7448/tai-khoan/xac-nhan'
$env:Notifications__OutboxEnabled = 'true'
Set-Location (Join-Path $repo 'backend/SangRental.Api')
dotnet (Join-Path $repo 'artifacts/customer-activity-check/SangRental.Api.dll') --urls https://localhost:7262 --environment Development

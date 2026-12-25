$env:CustomerIdentity__GoogleClientId = '475800713897-a0f467ct7q4jndmukpuir9t3vv7ma0ff.apps.googleusercontent.com'
$ErrorActionPreference = 'Stop'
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
$env:Notifications__OutboxEnabled = 'false'
dotnet run --project (Join-Path $PSScriptRoot '../backend/SangRental.Api') --no-build --no-launch-profile -- --urls https://localhost:7262 --environment Development

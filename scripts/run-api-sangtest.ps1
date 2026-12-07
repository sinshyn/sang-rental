$ErrorActionPreference = 'Stop'
$secretPath = Join-Path $env:APPDATA 'Microsoft/UserSecrets/SangRental-Api-development/secrets.json'
$secrets = Get-Content -Raw -LiteralPath $secretPath | ConvertFrom-Json
$connection = [System.Data.Common.DbConnectionStringBuilder]::new()
$connection.set_ConnectionString($secrets.'ConnectionStrings:SangRental')
if ($connection['data source'] -notin @('localhost,1436', '127.0.0.1,1436', 'tcp:127.0.0.1,1436')) {
    throw 'The SQL connection must point to localhost port 1436.'
}
$connection['data source'] = 'tcp:127.0.0.1,1436'
$connection['initial catalog'] = 'sangtest'
$env:ConnectionStrings__SangRental = $connection.get_ConnectionString()
try {
    dotnet run --project (Join-Path $PSScriptRoot '../backend/SangRental.Api') --no-launch-profile -- --urls https://localhost:7261 --environment Development
} finally {
    Remove-Item Env:ConnectionStrings__SangRental -ErrorAction SilentlyContinue
}

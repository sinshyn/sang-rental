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
$env:BookingReturns__Enabled = 'true'
$env:ManualPayments__Enabled = 'true'
$env:BookingDocuments__Enabled = 'true'
$env:BookingDocuments__RetentionEnabled = 'true'
$env:BookingDocuments__AdminUploadEnabled = 'true'
$env:Notifications__BookingEmailsEnabled = 'true'
$env:Notifications__OutboxEnabled = 'true'
$env:Notifications__PickupRemindersEnabled = 'true'
try {
    Set-Location (Join-Path $PSScriptRoot '../backend/SangRental.Api')
    dotnet (Join-Path $PSScriptRoot '../artifacts/admin-employee-final/SangRental.Api.dll') --urls https://localhost:7261 --environment Development
} finally {
    Remove-Item Env:ConnectionStrings__SangRental -ErrorAction SilentlyContinue
    Remove-Item Env:BookingReturns__Enabled -ErrorAction SilentlyContinue
    Remove-Item Env:ManualPayments__Enabled -ErrorAction SilentlyContinue
    Remove-Item Env:BookingDocuments__Enabled -ErrorAction SilentlyContinue
    Remove-Item Env:BookingDocuments__RetentionEnabled -ErrorAction SilentlyContinue
    Remove-Item Env:BookingDocuments__AdminUploadEnabled -ErrorAction SilentlyContinue
    Remove-Item Env:Notifications__BookingEmailsEnabled -ErrorAction SilentlyContinue
    Remove-Item Env:Notifications__OutboxEnabled -ErrorAction SilentlyContinue
    Remove-Item Env:Notifications__PickupRemindersEnabled -ErrorAction SilentlyContinue
}

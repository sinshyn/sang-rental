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
$env:CustomerIdentity__Enabled = 'true'
$env:CustomerIdentity__GoogleClientId = '475800713897-a0f467ct7q4jndmukpuir9t3vv7ma0ff.apps.googleusercontent.com'
$env:CustomerIdentity__ConfirmationPage = 'https://localhost:7448/tai-khoan/xac-nhan'
$env:CustomerIdentity__PasswordResetPage = 'https://localhost:7448/tai-khoan/dat-lai-mat-khau'
$env:BookingReturns__Enabled = 'true'
$env:ManualPayments__Enabled = 'true'
$env:BookingDocuments__Enabled = 'true'
$env:BookingDocuments__RetentionEnabled = 'true'
$env:BookingDocuments__AdminUploadEnabled = 'true'
$env:CompanySigning__Enabled = 'true'
$env:Handover__Enabled = 'true'
$env:Handover__ConfirmationEnabled = 'true'
$env:Notifications__BookingEmailsEnabled = 'true'
$env:Notifications__OutboxEnabled = 'true'
$env:Notifications__PickupRemindersEnabled = 'true'
try {
    Set-Location 'D:\dotNet\Project-DotNet\fullproject\sangrental\backend\SangRental.Api'
    dotnet 'D:\dotNet\Project-DotNet\fullproject\sangrental\.tmp-fleet-search-build\SangRental.Api.dll' --urls https://localhost:7261 --environment Development
} finally {
    Remove-Item Env:ConnectionStrings__SangRental -ErrorAction SilentlyContinue
    Remove-Item Env:CustomerIdentity__Enabled -ErrorAction SilentlyContinue
    Remove-Item Env:CustomerIdentity__GoogleClientId -ErrorAction SilentlyContinue
    Remove-Item Env:CustomerIdentity__ConfirmationPage -ErrorAction SilentlyContinue
    Remove-Item Env:CustomerIdentity__PasswordResetPage -ErrorAction SilentlyContinue
    Remove-Item Env:BookingReturns__Enabled -ErrorAction SilentlyContinue
    Remove-Item Env:ManualPayments__Enabled -ErrorAction SilentlyContinue
    Remove-Item Env:BookingDocuments__Enabled -ErrorAction SilentlyContinue
    Remove-Item Env:BookingDocuments__RetentionEnabled -ErrorAction SilentlyContinue
    Remove-Item Env:BookingDocuments__AdminUploadEnabled -ErrorAction SilentlyContinue
    Remove-Item Env:CompanySigning__Enabled -ErrorAction SilentlyContinue
    Remove-Item Env:Handover__Enabled -ErrorAction SilentlyContinue
    Remove-Item Env:Handover__ConfirmationEnabled -ErrorAction SilentlyContinue
    Remove-Item Env:Notifications__BookingEmailsEnabled -ErrorAction SilentlyContinue
    Remove-Item Env:Notifications__OutboxEnabled -ErrorAction SilentlyContinue
    Remove-Item Env:Notifications__PickupRemindersEnabled -ErrorAction SilentlyContinue
}

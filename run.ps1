Get-Process SangRental.Api -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep 2
& "$PSScriptRoot\scripts\run-api-sangtest.ps1"

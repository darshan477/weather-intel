<#
    Weather Intelligence — verify the full stack.

    Ensures the backend (:8000) and frontend (:3000) are running, then executes
    the Playwright end-to-end suite against them. Any extra arguments are passed
    straight through to `playwright test`, for example:

        .\verify.ps1 --project=desktop -g "dashboard"
        .\verify.ps1 --project=mobile

    Requires both servers to be started at least once with .\start.ps1 so that
    dependencies exist.
#>
param([Parameter(ValueFromRemainingArguments = $true)] [string[]] $PlaywrightArgs)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$logDir = Join-Path $env:TEMP "wi-logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

function Test-Port([int]$port) {
    return [bool](Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue)
}

function Wait-Port([int]$port, [int]$seconds = 60) {
    $deadline = (Get-Date).AddSeconds($seconds)
    while ((Get-Date) -lt $deadline) {
        if (Test-Port $port) { return $true }
        Start-Sleep -Seconds 1
    }
    return $false
}

if (-not (Test-Port 8000)) {
    Write-Host "-> Backend not running, starting it"
    $python = Join-Path $root "backend\.venv\Scripts\python.exe"
    if (-not (Test-Path $python)) { throw "Run .\start.ps1 first to create the virtual environment." }
    Start-Process -FilePath $python `
        -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000" `
        -WorkingDirectory (Join-Path $root "backend") -WindowStyle Hidden `
        -RedirectStandardOutput (Join-Path $logDir "backend.out.log") `
        -RedirectStandardError (Join-Path $logDir "backend.err.log")
}

if (-not (Test-Port 3000)) {
    Write-Host "-> Frontend not running, starting it"
    Start-Process -FilePath "C:\Program Files\nodejs\node.exe" `
        -ArgumentList "node_modules\next\dist\bin\next", "start", "-p", "3000" `
        -WorkingDirectory (Join-Path $root "frontend") -WindowStyle Hidden `
        -RedirectStandardOutput (Join-Path $logDir "frontend.out.log") `
        -RedirectStandardError (Join-Path $logDir "frontend.err.log")
}

if (-not (Wait-Port 8000 90)) { throw "Backend did not start on :8000. See $logDir\backend.err.log" }
if (-not (Wait-Port 3000 90)) { throw "Frontend did not start on :3000. See $logDir\frontend.out.log" }

Write-Host "-> Stack is up (api :8000, web :3000). Running Playwright."
Push-Location (Join-Path $root "frontend")
try {
    if ($PlaywrightArgs.Count -gt 0) {
        npx playwright test @PlaywrightArgs
    } else {
        npx playwright test
    }
} finally {
    Pop-Location
}

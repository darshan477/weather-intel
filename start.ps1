<#
    Weather Intelligence - one-command local launcher (Windows PowerShell).

    Starts:
      - FastAPI backend   http://127.0.0.1:8000  (internal; proxied by Next.js)
      - Next.js frontend  http://localhost:3000  (app, API, docs, health)

    Both run as detached processes with logs in %TEMP%\wi-logs, so they keep
    running after this window closes. Stop them with .\stop.bat
#>

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$logDir = Join-Path $env:TEMP "wi-logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

function Test-Port([int]$port) {
    return [bool](Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue)
}

function Wait-Port([int]$port, [int]$seconds = 90) {
    $deadline = (Get-Date).AddSeconds($seconds)
    while ((Get-Date) -lt $deadline) {
        if (Test-Port $port) { return $true }
        Start-Sleep -Seconds 1
    }
    return $false
}

# --- Backend ---------------------------------------------------------------
if (Test-Port 8000) {
    Write-Host "-> Backend already listening on :8000"
} else {
    $python = Join-Path $root "backend\.venv\Scripts\python.exe"
    if (-not (Test-Path $python)) {
        Write-Host "-> Creating Python virtual environment (first run)"
        $systemPython = (Get-Command python -ErrorAction SilentlyContinue).Source
        if (-not $systemPython) { throw "Python not found on PATH. Install Python 3.11+ and retry." }
        & $systemPython -m venv (Join-Path $root "backend\.venv")
        & (Join-Path $root "backend\.venv\Scripts\python.exe") -m pip install --quiet -r (Join-Path $root "backend\requirements.txt")
    }
    Write-Host "-> Starting FastAPI on http://127.0.0.1:8000"
    Start-Process -FilePath $python `
        -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000" `
        -WorkingDirectory (Join-Path $root "backend") -WindowStyle Hidden `
        -RedirectStandardOutput (Join-Path $logDir "backend.out.log") `
        -RedirectStandardError (Join-Path $logDir "backend.err.log")
}

# --- Frontend --------------------------------------------------------------
if (Test-Port 3000) {
    Write-Host "-> Frontend already listening on :3000"
} else {
    $node = (Get-Command node -ErrorAction SilentlyContinue).Source
    if (-not $node) { throw "Node.js not found on PATH. Install Node.js 20+ and retry." }
    if (-not (Test-Path (Join-Path $root "frontend\node_modules"))) {
        Write-Host "-> Installing frontend dependencies (first run, may take a few minutes)"
        Push-Location (Join-Path $root "frontend")
        npm install
        Pop-Location
    }
    Write-Host "-> Starting Next.js on http://localhost:3000"
    Start-Process -FilePath $node `
        -ArgumentList "node_modules\next\dist\bin\next", "start", "-p", "3000" `
        -WorkingDirectory (Join-Path $root "frontend") -WindowStyle Hidden `
        -RedirectStandardOutput (Join-Path $logDir "frontend.out.log") `
        -RedirectStandardError (Join-Path $logDir "frontend.err.log")
}

$apiUp = Wait-Port 8000 120
$webUp = Wait-Port 3000 120

# Verify the whole stack through the single public origin.
$healthy = $false
if ($apiUp -and $webUp) {
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:3000/health" -UseBasicParsing -TimeoutSec 20
        $healthy = $response.StatusCode -eq 200
    } catch {
        $healthy = $false
    }
}

Write-Host ""
if ($healthy) {
    Write-Host "  Ready: http://localhost:3000"
} else {
    Write-Host "  Warning: not healthy yet. Check the logs in $logDir"
}
Write-Host ""
Write-Host "  Dashboard   http://localhost:3000"
Write-Host "  Weather map http://localhost:3000/map"
Write-Host "  Data        http://localhost:3000/about"
Write-Host "  API docs    http://localhost:3000/docs"
Write-Host "  Logs        $logDir"
Write-Host ""
Write-Host "Stop everything with: .\stop.bat"

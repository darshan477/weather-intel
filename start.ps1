<#
    Weather Intelligence â€” one-command local launcher (Windows PowerShell).

    Starts:
      â€¢ FastAPI backend  http://localhost:8000  (docs at /docs)
      â€¢ Next.js frontend http://localhost:3000

    Both run as detached processes with logs in %TEMP%\wi-logs, so they keep
    running after this window closes. Stop them with .\stop.ps1
#>

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$logDir = Join-Path $env:TEMP "wi-logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

function Test-Port([int]$port) {
    return [bool](Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue)
}

# â”€â”€ Backend â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
if (Test-Port 8000) {
    Write-Host "â†’ Backend already listening on :8000"
} else {
    $python = Join-Path $root "backend\.venv\Scripts\python.exe"
    if (-not (Test-Path $python)) {
        Write-Host "â†’ Creating Python virtual environment (first run)â€¦"
        $systemPython = (Get-Command python -ErrorAction SilentlyContinue).Source
        if (-not $systemPython) { throw "Python not found on PATH. Install Python 3.11+ and retry." }
        & $systemPython -m venv (Join-Path $root "backend\.venv")
    }
    Write-Host "â†’ Starting FastAPI on http://localhost:8000"
    Start-Process -FilePath $python `
        -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000" `
        -WorkingDirectory (Join-Path $root "backend") -WindowStyle Hidden `
        -RedirectStandardOutput (Join-Path $logDir "backend.out.log") `
        -RedirectStandardError (Join-Path $logDir "backend.err.log")
}

# â”€â”€ Frontend â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
if (Test-Port 3000) {
    Write-Host "â†’ Frontend already listening on :3000"
} else {
    $node = (Get-Command node -ErrorAction SilentlyContinue).Source
    if (-not $node) { throw "Node.js not found on PATH. Install Node.js 20+ and retry." }
    if (-not (Test-Path (Join-Path $root "frontend\node_modules"))) {
        Write-Host "â†’ Installing frontend dependencies (first run, may take a few minutes)â€¦"
        Push-Location (Join-Path $root "frontend")
        npm install
        Pop-Location
    }
    Write-Host "â†’ Starting Next.js on http://localhost:3000"
    Start-Process -FilePath $node `
        -ArgumentList "node_modules\next\dist\bin\next", "dev", "-p", "3000" `
        -WorkingDirectory (Join-Path $root "frontend") -WindowStyle Hidden `
        -RedirectStandardOutput (Join-Path $logDir "frontend.out.log") `
        -RedirectStandardError (Join-Path $logDir "frontend.err.log")
}

Write-Host ""
Write-Host "Waiting for both servicesâ€¦"
$deadline = (Get-Date).AddSeconds(90)
while ((Get-Date) -lt $deadline) {
    $api = Test-Port 8000
    $web = Test-Port 3000
    if ($api -and $web) { break }
    Start-Sleep -Seconds 2
}

Write-Host ""
Write-Host "  Dashboard   http://localhost:3000"
Write-Host "  Weather map http://localhost:3000/map"
Write-Host "  API docs    http://localhost:8000/docs"
Write-Host "  Logs        $logDir"
Write-Host ""
Write-Host "Stop everything with: .\stop.ps1"


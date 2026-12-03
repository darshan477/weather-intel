# Stops the Weather Intelligence dev servers on ports 8000 (FastAPI) and 3000 (Next.js).
$ports = @(8000, 3000)
foreach ($port in $ports) {
    $connections = Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue
    if (-not $connections) {
        Write-Host "-> Nothing listening on :$port"
        continue
    }
    foreach ($processId in ($connections | Select-Object -ExpandProperty OwningProcess -Unique)) {
        $proc = Get-Process -Id $processId -ErrorAction SilentlyContinue
        if ($proc) {
            Write-Host "-> Stopping $($proc.ProcessName) (PID $processId) on :$port"
            Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
        }
    }
}
Write-Host "Done."

# Stops the Weather Intelligence dev servers on ports 8000 (FastAPI) and 3000 (Next.js).
$ports = @(8000, 3000)
foreach ($port in $ports) {
    $connections = Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue
    if (-not $connections) {
        Write-Host "â†’ Nothing listening on :$port"
        continue
    }
    foreach ($pid in ($connections | Select-Object -ExpandProperty OwningProcess -Unique)) {
        $proc = Get-Process -Id $pid -ErrorAction SilentlyContinue
        if ($proc) {
            Write-Host "â†’ Stopping $($proc.ProcessName) (PID $pid) on :$port"
            Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
        }
    }
}
Write-Host "Done."


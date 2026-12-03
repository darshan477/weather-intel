@echo off
rem Double-click this file to start everything.
rem Serves the app, API and docs on a single origin: http://localhost:3000
setlocal
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start.ps1"
echo.
pause

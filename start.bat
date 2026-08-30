@echo off
title Aircraft Blade Inspection System - Startup
echo ============================================================
echo   Aircraft Blade Inspection System - Docker Startup Script
echo ============================================================
echo.



REM --- Stop any existing containers (this also frees ports) ---
echo.
echo [2/4] Stopping existing blade-defect containers...
docker compose down >nul 2>&1
echo       Containers stopped. OK

REM --- Create required directories ---
echo.
echo [3/4] Creating required directories...
if not exist storage\uploads mkdir storage\uploads
if not exist storage\results mkdir storage\results
if not exist storage\retrain mkdir storage\retrain
if not exist storage\defective mkdir storage\defective
if not exist quick_uploads mkdir quick_uploads
if not exist backend\models mkdir backend\models
echo       Directories ready. OK

REM --- Kill any non-Docker processes on our ports ---
echo.
echo       Checking for port conflicts...
powershell -Command "Get-NetTCPConnection -LocalPort 5173 -ErrorAction SilentlyContinue | ForEach-Object { $p = Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue; if ($p -and $p.ProcessName -notmatch 'docker|com.docker') { Write-Host ('       Killing ' + $p.ProcessName + ' on port 5173'); Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue } }"
powershell -Command "Get-NetTCPConnection -LocalPort 8001 -ErrorAction SilentlyContinue | ForEach-Object { $p = Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue; if ($p -and $p.ProcessName -notmatch 'docker|com.docker') { Write-Host ('       Killing ' + $p.ProcessName + ' on port 8001'); Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue } }"
echo       Ports ready. OK

REM --- Build and start ---
echo.
echo [4/4] Starting containers...
echo.
docker compose up -d

echo.
if errorlevel 1 (
    echo ============================================================
    echo   ERROR: Docker Compose failed. Check the output above.
    echo ============================================================
) else (
    echo ============================================================
    echo   SUCCESS! All containers are running.
    echo.
    echo   Open in your browser:  http://localhost:5173
    echo.
    echo   Backend API:           http://localhost:8001
    echo   Nginx Proxy:           http://localhost:5173
    echo ============================================================
    echo.
    echo [5/5] Opening browser...
    start http://localhost:5173
)
echo.
pause

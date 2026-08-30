@echo off
title Aircraft Turbine Blade Defect Detection System

echo ============================================================
echo   Starting Blade Defect Detection System (Windows)
echo ============================================================

set "SCRIPT_DIR=%~dp0"
cd /d "%SCRIPT_DIR%"

:: Check python virtual environment
if not exist "bfl_venv\Scripts\activate.bat" (
    echo [INFO] Virtual environment 'bfl_venv' not found.
    echo [INFO] Creating Python virtual environment 'bfl_venv'...
    py -m venv bfl_venv
    if errorlevel 1 (
        python -m venv bfl_venv
    )
    echo [INFO] Installing Python dependencies...
    call bfl_venv\Scripts\activate.bat
    pip install -r requirements_minimal.txt
)

:: Check frontend node_modules
if not exist "frontend\node_modules" (
    echo [INFO] Installing frontend dependencies...
    cd frontend
    call npm install
    cd "%SCRIPT_DIR%"
)

echo [INFO] Starting Backend (FastAPI on Port 8001)...
start "Blade Defect Backend" cmd /k "call bfl_venv\Scripts\activate.bat && cd backend && python main.py"

timeout /t 3 /nobreak >nul

echo [INFO] Starting Frontend (Vite on Port 5173 with Wi-Fi access)...
start "Blade Defect Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo ============================================================
echo   SYSTEM READY!
echo ============================================================
echo   Local Access:   http://localhost:5173
echo   Network Access: Open Command Prompt, run 'ipconfig' to find your IPv4 address!
echo ============================================================
echo   Close the popped-up command windows to stop the servers.
echo ============================================================
echo.
pause

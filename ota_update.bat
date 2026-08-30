@echo off
REM ============================================================
REM   Aircraft Blade Inspection System - OTA Update (Method A)
REM   ----------------------------------------------------------
REM   Double-click this file (or press "UPDATE SYSTEM" in the
REM   HMI Settings screen) to pull the newest AI models / UI
REM   fixes from your server and restart the containers.
REM
REM   DATA SAFETY:  Everything under .\storage (inspection logs,
REM   reports and photos) is NOT tracked by Git and remains
REM   completely untouched by every update.
REM
REM   Usage:  ota_update.bat          full OTA update (code + AI models)
REM           ota_update.bat CHECK    pre-flight checks only
REM
REM   AI MODELS: backend\models\*.pt/*.pth ship over this very channel
REM   (re-included in .gitignore). Weights arriving in an update are
REM   detected automatically and the backend container is restarted to
REM   load them. Large weights should be pushed via Git LFS - the script
REM   runs 'git lfs pull' automatically when LFS is available.
REM ============================================================
setlocal EnableExtensions

set "SCRIPT_DIR=%~dp0"
cd /d "%SCRIPT_DIR%"

REM Audit log lives under storage (never tracked by git)
if not exist "storage\logs" mkdir "storage\logs"
for /f %%T in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HHmmss"') do set "STAMP=%%T"
set "LOG_FILE=%SCRIPT_DIR%storage\logs\ota_update_%STAMP%.log"
set "LOG_FILE_SHORT=storage\logs\ota_update_%STAMP%.log"

set "MODE=UPDATE"
if /i "%~1"=="CHECK" set "MODE=CHECK"

if not defined OTA_BRANCH set "OTA_BRANCH=main"
set "STASHED=0"
set "MODEL_CHANGED=0"

title Aircraft Blade Inspection System - OTA Update [%MODE%]
color 0B

echo ============================================================
echo   AIRCRAFT BLADE INSPECTION SYSTEM - OTA UPDATE
echo   Mode: %MODE%       Started: %DATE% %TIME%
echo ============================================================
echo(
call :writelog "============================================================"
call :writelog "OTA UPDATE STARTED  Mode=%MODE%"
call :writelog "============================================================"

echo [1/6] Verifying required tools (Git, Docker)...
where git >nul 2>nul || call :fatal "Git for Windows is not installed or not in PATH."
where docker >nul 2>nul || call :fatal "Docker Desktop is not installed, not running, or not in PATH."
echo       Tools found. OK
call :writelog "Tools verified: git + docker present."

echo [2/6] Checking connection to the update server...
if not exist ".git" goto :not_a_repository
git remote get-url origin >nul 2>nul || call :fatal "Repo has no remote 'origin'. Run: git remote add origin https://github.com/toshalkumbhar8979-design/Aircraft_Blade_Inspection_System_Windows.git"
for /f "delims=" %%U in ('git remote get-url origin 2^>nul') do set "REPO_URL=%%U"
echo       Update server: %REPO_URL%
call :writelog "Remote origin = %REPO_URL%"

echo [3/6] Reading current installed version...
for /f %%V in ('git rev-parse --short HEAD 2^>nul') do set "OLD_VERSION=%%V"
if not defined OLD_VERSION call :fatal "Cannot read current version (empty repository?)."
echo       Installed version: %OLD_VERSION%

echo [4/6] Protecting any local modifications...
set "DIRTY="
for /f "delims=" %%L in ('git status --porcelain 2^>nul') do set "DIRTY=1"
if not defined DIRTY goto :tree_clean
echo       Local code changes detected - stashing them safely...
git stash push -u -m "OTA auto-stash %STAMP%" >nul 2>nul
if errorlevel 1 call :fatal "Could not stash local changes - aborting to protect your edits."
set "STASHED=1"
echo       Stashed OK. Review anytime with:  git stash pop
call :writelog "Local modifications auto-stashed."
goto :pull_updates

:tree_clean
echo       Working tree clean - nothing to stash.

:pull_updates
echo [5/6] Pulling latest AI models + system updates (origin/%OTA_BRANCH%)...
call :writelog "Pulling origin/%OTA_BRANCH% ..."
git pull --ff-only origin %OTA_BRANCH% >>"%LOG_FILE%" 2>&1
if errorlevel 1 goto :pull_conflict

REM Best-effort fetch of large weights stored with Git LFS (ignored if unused)
where git-lfs >nul 2>nul && git lfs pull >>"%LOG_FILE%" 2>&1

for /f %%V in ('git rev-parse --short HEAD 2^>nul') do set "NEW_VERSION=%%V"
echo       Version: %OLD_VERSION% --^> %NEW_VERSION%
call :writelog "Updated %OLD_VERSION% to %NEW_VERSION%."

REM Detect newly delivered AI model weights (e.g. blade_detect.pt / hr_net.pth)
set "MODEL_CHANGED=0"
git diff --name-only %OLD_VERSION% %NEW_VERSION% -- backend/models 2>nul | findstr /r "." >nul && set "MODEL_CHANGED=1"
if "%MODEL_CHANGED%"=="1" (
    echo       New AI model weights received:
    call :writelog "New AI model weights delivered:"
    for /f "delims=" %%F in ('git diff --name-only %OLD_VERSION% %NEW_VERSION% -- backend/models 2^>nul') do (
        echo         - %%F
        call :writelog "   ~ %%F"
    )
) else (
    echo       No new AI model weights in this update.
    call :writelog "No AI model weight changes in this update."
)

if /i "%MODE%"=="CHECK" goto :check_passed

echo [6/6] Rebuilding and restarting containers (usually under 30 seconds)...
docker compose up --build -d >>"%LOG_FILE%" 2>&1
if errorlevel 1 goto :compose_failed

REM Model weights are bind-mounted; a container restart loads them into memory
if "%MODEL_CHANGED%"=="1" (
    echo       Loading updated AI models into the backend...
    docker compose restart backend >>"%LOG_FILE%" 2>&1
    if errorlevel 1 goto :compose_failed
    echo       Backend restarted with updated AI models. OK
    call :writelog "Backend container restarted to load updated model weights."
)

echo       Containers running. Current status:
echo(
docker compose ps
echo(
call :writelog "Containers rebuilt and restarted successfully."

:success_banner
echo ============================================================
echo   UPDATE COMPLETE!
echo   New version: %NEW_VERSION%
if "%MODEL_CHANGED%"=="1" (echo   AI MODELS:   updated + loaded into backend.) else (echo   AI MODELS:   unchanged.)
echo.
echo   Open your browser:     http://localhost:5173
echo   Backend API:           http://localhost:8001
echo.
echo   Your inspection logs, reports and photos in .\storage
echo   were NOT touched. Update log: %LOG_FILE_SHORT%
echo ============================================================
call :writelog "OTA UPDATE FINISHED SUCCESSFULLY."
echo(
if /i "%MODE%"=="CHECK" exit /b 0
pause
exit /b 0

:check_passed
echo ============================================================
echo   PRE-FLIGHT CHECK PASSED - system is ready for OTA update!
if "%MODEL_CHANGED%"=="1" (echo   New AI model weights downloaded - they load into the backend on the next full update.) else (echo   No new AI model weights in this update.)
echo   Containers were NOT restarted (CHECK mode). Data in .\storage is untouched.
echo ============================================================
call :writelog "CHECK mode finished successfully."
echo(
exit /b 0

REM ---------------- Problem handlers --------------------------

:not_a_repository
echo(
echo   *** This folder is not connected to the update server yet. ***
echo(
echo   One-time setup - open Command Prompt in this folder and run:
echo(
echo       git init
echo       git checkout -b main
echo       git lfs install                 ^(only if models use Git LFS^)
echo       git remote add origin https://github.com/toshalkumbhar8979-design/Aircraft_Blade_Inspection_System_Windows.git
echo       git fetch origin
echo       git reset --hard origin/main
echo       git add -A ^&^& git commit -m "Baseline" ^&^& git push -u origin main
echo(
call :writelog "FAILED: folder is not a Git repository yet."
goto :abort_console

:pull_conflict
echo(
echo   *** Update could not be applied (server history diverged locally). ***
echo   Nothing was broken. Local edits remain safe in the stash.
echo   Ask engineering support, or inspect with:  git status
echo(
call :writelog "FAILED: fast-forward merge refused (diverged history)."
goto :abort_console

:compose_failed
echo(
echo   *** Docker Compose could not restart the containers. ***
echo   Code WAS updated, but the old containers kept running or stopped.
echo   Start Docker Desktop, then simply double-click ota_update.bat again.
echo(
call :writelog "FAILED: docker compose up returned an error."
goto :abort_console

:abort_console
echo(
echo   Inspection logs, reports and photos in .\storage are untouched.
echo   Details written to: %LOG_FILE_SHORT%
echo(
call :writelog "OTA UPDATE ABORTED."
if /i "%MODE%"=="CHECK" exit /b 1
pause
exit /b 1

REM ---------------- Helpers -----------------------------------

:writelog
>>"%LOG_FILE%" echo [%DATE% %TIME%]  %~1
goto :eof

:fatal
echo(
echo   *** ERROR: %~1 ***
call :writelog "FATAL: %~1"
if "%STASHED%"=="1" (
    git stash pop >nul 2>nul
    echo   Your local changes were restored from the stash.
    call :writelog "Local modifications restored from stash after failure."
)
echo(
echo   Aborted before anything changed - your data in .\storage is safe.
echo   Details written to: %LOG_FILE_SHORT%
echo(
call :writelog "OTA UPDATE ABORTED (pre-flight failure)."
if /i "%MODE%"=="CHECK" exit /b 1
pause
exit /b 1
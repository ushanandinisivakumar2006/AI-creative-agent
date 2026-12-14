@echo off
title LUNOVA - AI Creative Studio Launcher
cd /d "%~dp0"

echo ==================================================
echo   LUNOVA - AI Creative Studio
echo   Where Imagination Comes to Light.
echo ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js was not found in PATH. Please install Node.js v20+ first.
    pause
    exit /b 1
)

if not exist "%~dp0backend\.env" (
    if exist "%~dp0backend\.env.example" (
        copy "%~dp0backend\.env.example" "%~dp0backend\.env" >nul
        echo [INFO] Created backend\.env from backend\.env.example.
    )
)

echo [0/4] Stopping any previous LUNOVA servers on ports 3001 and 5173...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3001 " ^| findstr "LISTENING"') do (
    taskkill /F /PID %%a >nul 2>nul
)
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173 " ^| findstr "LISTENING"') do (
    taskkill /F /PID %%a >nul 2>nul
)

if not exist "%~dp0backend\node_modules" (
    echo [1/4] Installing backend dependencies...
    pushd "%~dp0backend"
    call npm.cmd install
    popd
) else (
    echo [1/4] Backend dependencies found.
)

if not exist "%~dp0frontend\node_modules" (
    echo [2/4] Installing frontend dependencies...
    pushd "%~dp0frontend"
    call npm.cmd install
    popd
) else (
    echo [2/4] Frontend dependencies found.
)

echo [3/4] Starting LUNOVA Backend on http://localhost:3001 ...
start "LUNOVA Backend (3001)" /D "%~dp0backend" cmd /k "npm.cmd run dev"

ping -n 3 127.0.0.1 >nul

echo [4/4] Starting LUNOVA Frontend on http://localhost:5173 ...
start "LUNOVA Frontend (5173)" /D "%~dp0frontend" cmd /k "npm.cmd run dev"

ping -n 4 127.0.0.1 >nul
echo Opening http://localhost:5173 in your browser...
start "" "http://localhost:5173"

echo.
echo LUNOVA is running!
echo - Frontend: http://localhost:5173
echo - Backend:  http://localhost:3001
echo Close the Backend and Frontend windows when you want to stop.
echo.
pause
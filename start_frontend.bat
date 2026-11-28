@echo off
title Vision Fusion 2.0 - Frontend (Vite)
echo ===================================================
echo   Vision Fusion 2.0 - Starting Frontend Server
echo ===================================================
echo.
cd /d "%~dp0frontend"
if not exist "node_modules" (
    echo [ERROR] node_modules not found in frontend!
    echo Please run npm install first.
    pause
    exit /b 1
)
echo Starting Vite Dev Server on http://127.0.0.1:5173 ...
echo.
npm run dev
pause

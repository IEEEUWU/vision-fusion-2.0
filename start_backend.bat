@echo off
title Vision Fusion 2.0 - Backend (FastAPI)
echo ===================================================
echo   Vision Fusion 2.0 - Starting Backend Server
echo ===================================================
echo.
cd /d "%~dp0backend"
if not exist "venv\Scripts\python.exe" (
    echo [ERROR] Virtual environment not found in backend\venv!
    echo Please run setup.bat first.
    pause
    exit /b 1
)
echo Starting FastAPI on http://127.0.0.1:8000 ...
echo Swagger API Docs: http://127.0.0.1:8000/api/v1/docs
echo.
venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
pause

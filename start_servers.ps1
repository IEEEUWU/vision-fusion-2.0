# Vision Fusion 2.0 - PowerShell Launcher
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "===================================================" -ForegroundColor Cyan
Write-Host "  Vision Fusion 2.0 - Launching Backend & Frontend" -ForegroundColor Cyan
Write-Host "===================================================" -ForegroundColor Cyan

# 1. Launch Backend in a separate window
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$scriptDir\backend'; Write-Host 'Starting Backend FastAPI...' -ForegroundColor Green; .\venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"

# 2. Launch Frontend in a separate window
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$scriptDir\frontend'; Write-Host 'Starting Frontend Vite...' -ForegroundColor Green; npm run dev"

Write-Host "`nBoth servers have been launched in separate windows!" -ForegroundColor Green
Write-Host "Backend API:  http://127.0.0.1:8000" -ForegroundColor Yellow
Write-Host "Frontend Web: http://127.0.0.1:5173" -ForegroundColor Yellow
Write-Host "Swagger Docs: http://127.0.0.1:8000/api/v1/docs`n" -ForegroundColor Yellow

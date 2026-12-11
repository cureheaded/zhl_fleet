@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Start-Wagenbezetting.ps1"
if errorlevel 1 (
    echo.
    echo Wagenbezetting kon niet starten. Controleer de melding hierboven.
    pause
)

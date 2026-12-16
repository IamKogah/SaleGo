@echo off
cd /d "%~dp0"
where py >nul 2>&1
if errorlevel 1 (
 python -B servidor.py --tls
) else (
 py -3 -B servidor.py --tls
)
pause

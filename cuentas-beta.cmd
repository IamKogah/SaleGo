@echo off
setlocal
cd /d "%~dp0" || exit /b 1
node mobile/scripts/cuentas.cjs %1
exit /b %errorlevel%
